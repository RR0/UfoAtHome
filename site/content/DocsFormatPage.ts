import { DocsSection } from "./DocsSection.js"
import { FormatVersion } from "../../src/engine/persistence/FormatVersion.js"
import { tagNames_fr } from "../../src/component/messages/TagNames_fr.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"
import { DocsFormatContextPage } from "./DocsFormatContextPage.js"
import { DocsFormatReadingsPage } from "./DocsFormatReadingsPage.js"
import { DocsFormatComponentsPage } from "./DocsFormatComponentsPage.js"
import { DocsFormatSourcesPage } from "./DocsFormatSourcesPage.js"
import { DocsFormatTimelinePage } from "./DocsFormatTimelinePage.js"
import { DocsUseCases } from "./DocsUseCases.js"

/**
 * "What is in the file?" — the recording format, field by field.
 *
 * Its own page because every other one refers to it: the editor exports one, the player and the
 * components read one, sharing is putting one at an address. It used to be the second half of
 * creating an observation, which left the others nothing to link to but a page about something else.
 */
export class DocsFormatPage extends DocsSection {

  readonly meta: PageMeta = {
    slug: "docs/format",
    navLabel: { en: "Sightings", fr: "Les observations", es: "Las observaciones", it: "Le osservazioni" },
    title: { en: "Sightings", fr: "Les observations", es: "Las observaciones", it: "Le osservazioni" },
    description: {
      en: "What a sighting is, then what its file holds, field by field: what was seen, the case that lists several "
        + "witnesses, where each value comes from, and a whole working example to type in; the rest on the pages under it.",
      fr: "Ce qu'est une observation, puis ce que contient son fichier, champ par champ : ce qui a été vu, le dossier qui "
        + "liste plusieurs témoins, d'où vient chaque valeur, et un exemple entier à taper ; la suite sur les pages qui en dépendent.",
      es: "Qué es una observación, y luego lo que contiene su archivo, campo por campo: lo que se vio, el caso que reúne a "
        + "varios testigos, de dónde viene cada valor, y un ejemplo completo para escribir; el resto en las páginas que dependen de ella.",
      it: "Che cos'è un'osservazione, poi che cosa contiene il suo file, campo per campo: ciò che è stato visto, il caso che "
        + "elenca più testimoni, da dove viene ogni valore, e un esempio completo da digitare; il resto nelle pagine che ne dipendono."
    },
    asideFromNav: true
  }

  private readonly lede: Said<string> = {
    en: "The different types of sighting in UFO@home and their format.",
    fr: "Les différents types d'observation dans UFO@home et leur format.",
    es: "Los distintos tipos de observación en UFO@home y su formato.",
    it: "I diversi tipi di osservazione in UFO@home e il loro formato."
  }

  /** The cards about an observation, the same as the documentation hub's (see DocsUseCases). */
  private readonly useCases = new DocsUseCases()

  /** The whole of `public/demo-data/example-minimal.json`, read at build time and quoted verbatim
   * below — see SiteBuilder.pages for why it is passed in rather than written out here. */
  constructor(private readonly example: string) {
    super()
  }

  render(language: SiteLanguage): string {
    return this.hero(language, this.meta.title, this.lede) + this.body(language)
  }

  private body(language: SiteLanguage): string {
    switch (language) {
      case "fr":
        return this.fr()
      case "es":
        return this.es()
      case "it":
        return this.it()
      default:
        return this.en()
    }
  }

  /**
   * Where each section that used to be on this page now is. The page held the whole technical side of an observation, components and sources
   * included, some 200 kB that a reader could only scroll through; what was the bulk of it now has pages of its own under this one (see
   * DocsFormatContextPage, DocsFormatReadingsPage, DocsFormatComponentsPage, DocsFormatSourcesPage).
   *
   * A link to a section is its anchor, and the anchor never reaches the server, so no redirect rule can follow it: a link made before, shared
   * or saved, is sent on from here (see `script`). A section that became a whole page is sent to that page's top.
   */
  static readonly MOVED: ReadonlyArray<readonly [string, string]> = [
    ["what-was-seen", "/docs/format/timeline/#what-was-seen"],
    ["everything-around-it", "/docs/format/context/#everything-around-it"],
    ["what-it-was-interpretations", "/docs/format/readings/#what-it-was-interpretations"],
    ["events-of-the-sky", "/docs/format/context/#events-of-the-sky"],
    ["another-reading-an-interpretation-is-another-sighting", "/docs/format/readings/#another-reading-an-interpretation-is-another-sighting"],
    ["the-weather-and-its-clouds", "/docs/format/context/#the-weather-and-its-clouds"],
    ["components", "/docs/format/components/"],
    ["standard-and-that-is-the-whole-design", "/docs/format/components/#standard-and-that-is-the-whole-design"],
    ["what-each-one-is-for", "/docs/format/components/#what-each-one-is-for"],
    ["how-they-fit-together", "/docs/format/components/#how-they-fit-together"],
    ["which-one-you-want", "/docs/format/components/#which-one-you-want"],
    ["putting-one-in-your-application", "/docs/format/components/#putting-one-in-your-application"],
    ["language", "/docs/format/components/#language"],
    ["rr0-sighting", "/docs/format/components/#rr0-sighting"],
    ["rr0-scene", "/docs/format/components/#rr0-scene"],
    ["rr0-sighting-editor", "/docs/format/components/#rr0-sighting-editor"],
    ["sources-and-choices", "/docs/format/sources/"],
    ["the-principles", "/docs/format/sources/#the-principles"],
    ["air", "/docs/format/sources/#air"],
    ["satellites", "/docs/format/sources/#satellites"],
    ["aircraft", "/docs/format/sources/#aircraft"],
    ["weather", "/docs/format/sources/#weather"],
    ["ground", "/docs/format/sources/#ground"],
    ["place-time", "/docs/format/sources/#place-time"],
    ["decor", "/docs/format/sources/#decor"]
  ]

  /** The pages under this one, where the technical side goes on: one line each, so that a reader knows what is there before going. */
  private further(language: SiteLanguage): string {
    const heading: Said<string> = { en: "Continued on other pages", fr: "La suite, sur d'autres pages", es: "La continuación, en otras páginas", it: "Il seguito, in altre pagine" }
    const pages: ReadonlyArray<readonly [string, Said<string>, Said<string>]> = [
      ["/docs/format/timeline/", DocsFormatTimelinePage.TITLE, {
        en: "what was seen, instant by instant: the shapes of the phenomenon, where they were in the witness's sky and how large.",
        fr: "ce qui a été vu, instant par instant : les formes du phénomène, leur place dans le ciel du témoin et leur taille.",
        es: "lo que se vio, instante a instante: las formas del fenómeno, dónde estaban en el cielo del testigo y de qué tamaño.",
        it: "ciò che è stato visto, istante per istante: le forme del fenomeno, dove erano nel cielo del testimone e quanto grandi."
      }],
      ["/docs/format/context/", DocsFormatContextPage.TITLE, {
        en: "the witness's movements and what they did, the instrument, the sound, the decor and the vehicles, what happened in the sky, and the weather with its clouds.",
        fr: "les déplacements du témoin et ce qu'il a fait, l'instrument, le son, le décor et les véhicules, ce qui s'est passé dans le ciel, et la météo avec ses nuages.",
        es: "los desplazamientos del testigo y lo que hizo, el instrumento, el sonido, el decorado y los vehículos, lo que ocurrió en el cielo, y el tiempo con sus nubes.",
        it: "gli spostamenti del testimone e ciò che ha fatto, lo strumento, il suono, lo scenario e i veicoli, ciò che è accaduto nel cielo, e il meteo con le sue nuvole."
      }],
      ["/docs/format/readings/", DocsFormatReadingsPage.TITLE, {
        en: "what the phenomenon may have been, stood in the scene and tested against the account, and why another reading is another sighting.",
        fr: "ce que le phénomène a pu être, placé dans la scène et mis à l'épreuve du compte rendu, et pourquoi une autre lecture est une autre observation.",
        es: "lo que pudo ser el fenómeno, situado en la escena y puesto a prueba frente al relato, y por qué otra lectura es otra observación.",
        it: "ciò che il fenomeno può essere stato, collocato nella scena e messo alla prova del resoconto, e perché un'altra lettura è un'altra osservazione."
      }],
      ["/docs/format/components/", DocsFormatComponentsPage.TITLE, {
        en: "the scene, the player and the editor that put a sighting on a page, and how to load them.",
        fr: "la scène, le lecteur et l'éditeur qui mettent une observation dans une page, et comment les charger.",
        es: "la escena, el reproductor y el editor que ponen una observación en una página, y cómo cargarlos.",
        it: "la scena, il lettore e l'editor che mettono un'osservazione in una pagina, e come caricarli."
      }],
      ["/docs/format/sources/", DocsFormatSourcesPage.TITLE, {
        en: "where what the scene shows comes from (sky, air, satellites, aircraft, weather, ground, decor) and the choices made with each.",
        fr: "d'où vient ce que la scène montre (ciel, air, satellites, avions, météo, sol, décor) et les choix faits avec chacun.",
        es: "de dónde viene lo que muestra la escena (cielo, aire, satélites, aviones, tiempo, suelo, decorado) y las decisiones tomadas con cada uno.",
        it: "da dove viene ciò che la scena mostra (cielo, aria, satelliti, aerei, meteo, suolo, scenario) e le scelte fatte con ciascuno."
      }]
    ]
    // French puts a space before the colon, the others do not.
    const colon = language === "fr" ? " :" : ":"
    return `<h2 id="further-on">${heading[language]}</h2>
    <ul>
${pages.map(([href, title, what]) => `      <li><a href="${href}"><strong>${title[language]}</strong></a>${colon} ${what[language]}</li>`).join("\n")}
    </ul>
`
  }

  script(): string {
    return `// A link to a section that has moved to a page of its own goes on to it (see DocsFormatPage.MOVED).
const moved = new Map(${JSON.stringify(DocsFormatPage.MOVED)})
const movedTo = moved.get(decodeURIComponent(location.hash.substring(1)))
if (movedTo) {
  location.replace(movedTo)
}
` + this.excerptsScript()
  }

  /** The tags a translation is known for, listed from the translations themselves so that the page
   * cannot fall behind them. */
  private tags(): string {
    return Object.keys(tagNames_fr).map(tag => `<code>${tag}</code>`).join(", ")
  }

  /** The example is quoted inside a `<pre>`, so its angle brackets and ampersands have to stop
   * being markup. */
  private escape(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  }

  private en(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
        <p>In UFO@home there are two types of sighting: the one the witness reports, and those the investigators theorize, the <a data-concept="reading" href="/docs/format/readings/">readings</a>. Both lead to simulations, which confront them with reality, that is with the known circumstances, simulated too.</p>
    <div class="uses">
${this.useCases.grid(this.useCases.observationCards("en"))}
    </div>

    <h2>The sighting file (advanced)</h2>
    <p>Whether it stands for a testimony or for a reading (an interpretation) of it, a sighting has properties of its own by which it is represented. These properties can be exported to a text file (JSON) at home, or published on a server of your choice where a UFO@home player or editor can read them.</p>

    <h3 id="a-whole-file">Example</h3>
    <p>The smallest recording that still states something — one silent oval crossing the sky over
      twelve seconds, on a real date at a real place. Everything else in the format is optional, and
      everything below is doing work:</p>
    <pre data-json=""><code>${this.escape(this.example)}</code></pre>
    <p class="small">To change it and see it play, paste it into <a href="/edit/">the editor</a>,
      which completes on every key the format has, offers the words each one accepts, and
      says what the model says about it.</p>
    <p>It is <a href="/demo-data/example-minimal.json"><code>/demo-data/example-minimal.json</code></a>
      on this site, so you can fetch it, and
      <a href="/play/?file=https://ufoathome.org/demo-data/example-minimal.json">play it</a> before changing
      anything. Note that <code>angular</code> and <code>bounds</code> both appear: the angle is what
      the file MEANS, and the pixels are re-derived from it on load — write the angle, and let a
      wrong guess at the pixels be corrected for you.</p>

    <h3>Value qualification</h3>
    <p>Any value of a recording can be written bare, which means the witness said it, or wrapped with where it comes from:</p>
    <pre data-json=""><code>{
  "durationSeconds": {
    "value": 15,
    "basis": "derived",
    "rationale": "13 to 18 s in the investigator's synthesis; the middle taken"
  }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>value</code></td><td>The value itself, as it would be written bare</td></tr>
      <tr><td><a href="#basis"><code>basis</code></a></td><td>What kind of value it is</td></tr>
      <tr><td><code>rationale</code></td><td>Why, or how it was worked out: one string, or one per language (<code>{ "fr": "…", "en": "…" }</code>), since a report on the case is read in its reader's language</td></tr>
      <tr><td><a href="#source"><code>source</code></a></td><td>Which thing it rests on, the one somebody would go and look at</td></tr>
      <tr><td><a href="#how"><code>how</code></a></td><td>How the witness came by it, which decides how far off it may be</td></tr>
      <tr><td><code>range</code></td><td>How far what is known lets it be: a number's least and greatest (<code>[50, 52]</code>), <code>null</code> on a side nothing bounds (<code>[350, null]</code>), or a time's EDTF interval (<code>"1976-06/1976-07"</code>). A reading may move the value within it, and contradicts what is known beyond it. Without one, a stated or derived value is what is known, and an assumed one is free</td></tr>
    </table>
    </div>
    <h4 id="basis"><code>basis</code>: what kind of value</h4>
    <p>The values of <code>basis</code>, from the most independent of the account to the freest:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Value</th><th>Meaning</th></tr>
      <tr><td><code>established</code></td><td>Settled away from the sighting and from the reconstruction: a document, a register, a survey, a measurement made by others away from the event (a radar, a published orbit); <code>rationale</code> names it</td></tr>
      <tr><td><code>measured</code></td><td>Read off an instrument during the sighting, by the witness or the investigator: a clock, a compass, a gauge, a picture</td></tr>
      <tr><td><code>stated</code></td><td>Said by the witness: what a bare value means</td></tr>
      <tr><td><code>derived</code></td><td>Worked out from what was said plus something checkable (a road's width, a map, a measured drawing); <code>rationale</code> gives the working</td></tr>
      <tr><td><code>assumed</code></td><td>Chosen so that the reconstruction has a value at all, where nothing settles it: <code>rationale</code> says why, <code>source</code> what the guess was made from. The list of what to go back to the witness or the file for</td></tr>
      <tr><td><code>fitted</code></td><td>Moved, within what is known, to see whether a hypothesis can be made to fit (<code>rationale</code> says which). Nothing is tested against it: moving it is no contradiction, and agreeing with it no finding</td></tr>
    </table>
    </div>
    <p>A reading is judged against any value that is neither <code>assumed</code> nor <code>fitted</code>: if it has to change it beyond its <code>range</code>, that is a contradiction. An <code>assumed</code> or <code>fitted</code> value, on the other hand, may be moved freely.</p>
    <p>The order of this table says how independent of the account a value is, not how precise: a register may be vague, a time read off a wristwatch exact. How precise it is goes in <code>range</code>.</p>
    <p>A value <code>measured</code> or <code>established</code> owes nothing to the witness's memory: it is held to the error of its reading, not to a law of perception. When its <code>range</code> gives both bounds, that is what the instrument is worth, and it is what counts. Otherwise, what the instrument named by its <code>how</code> is read to, as the sources give it (none of them measured on witnesses; a scale read to its smallest mark is within half of it, JCGM 100:2008, the GUM):</p>
    <ul>
      <li>a time read on a <code>clock</code> or a watch, to the minute: within half a minute. How far the clock itself was off is not in it, since nothing puts a figure on it: it goes in the <code>range</code>;</li>
      <li>an elevation: a <code>clinometer</code> within a quarter of a degree (Suunto PM-5 specification), a <code>phone</code> within 1.7° (Lee 2013);</li>
      <li>a heading: a <code>compass</code> graduated every 2° within 1°, a <code>phone</code> within 12° uncalibrated (IPIN 2013; 2.6° outdoors once calibrated, Lee 2013). An ignored magnetic declination comes on top;</li>
      <li>an <code>instrument</code> not named: the widest of its kind, for not knowing which it was is knowing no better than the worst;</li>
      <li>an angular size measured on a picture: one element of what the instrument resolves at that field, and only a bound below it. Where the resolution is not known (by eye, or a picture with no framing), a fifth: a convention, which no source puts a figure on.</li>
    </ul>
    <h4 id="source"><code>source</code>: what it rests on</h4>
    <p>The kinds of <code>source</code>, one at a time (none for a <code>fitted</code> value, turned by the author of a reading to test a hypothesis, which is where it comes from; for an <code>assumed</code> one, what the guess was made from):</p>
    <div class="table-scroll">
    <table>
      <tr><th>Kind</th><th>Fields</th></tr>
      <tr><td><code>said</code></td><td><code>{ interview, segment, range }</code>: the passage of an interview of the case, <code>interview</code> being that event's <code>id</code> and <code>segment</code> the turn of speech. A value the witness corrected cites the later interview, the others the first: what changed is read off what each value cites</td></tr>
      <tr><td><code>document</code></td><td><code>at</code> (a page, a question's number) and <code>url</code></td></tr>
      <tr><td><code>picture</code></td><td>The <code>id</code> of the picture of the recording it was measured on</td></tr>
      <tr><td><code>tool</code></td><td>What measured or computed it: IPACO, QGIS, a theodolite</td></tr>
    </table>
    <p>A <code>basis</code> does not always hold with its <code>source</code>: an <code>established</code> value never rests on <code>said</code>, since what the witness said is the account itself. It is <code>stated</code>, or <code>derived</code> when worked out of it. Nor does a <code>fitted</code> value name any source. The editor proposes <code>stated</code> when a passage is picked for either, and the validator reports both pairs.</p>
    </div>
    <h4 id="how"><code>how</code>: how the witness came by it</h4>
    <p>The values of <code>how</code>, by kind of value:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Kind of value</th><th>Values</th></tr>
      <tr><td>Time or duration</td><td><code>clock</code>, <code>anchored</code> (to an event), <code>estimated</code></td></tr>
      <tr><td>Size</td><td><code>shown-on-the-spot</code>, <code>arm-length-gauge</code>, <code>recalled-object</code> ("like the full Moon": compared with a thing they know, not estimated at arm's length, which a witness overstates three to four times)</td></tr>
      <tr><td>Elevation</td><td><code>clinometer</code>, <code>phone</code>, <code>instrument</code> (one not named), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Heading</td><td><code>compass</code>, <code>phone</code>, <code>instrument</code> (one not named), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Distance</td><td><code>occlusion</code>, <code>known-size</code>, <code>triangulation</code>, <code>estimated</code></td></tr>
    </table>
    </div>
    <p>In the editor, all of this is written in the window of the value's basis pill. The passages offered are the case's interviews, the pictures the recording's own. The objects followed in a video (Pictures, <em>Objects in the video</em>) are written with their first direction and size <code>measured</code>, the video named in the rationale.</p>

    <h3>Sections</h3>
    <p>The sections of the file are described below one by one, in the order of the editor's tabs. Each is headed by the property (or properties) of the file that holds the main part of it, and brings together the fields about the same subject; in the file, all these fields are at the same level.</p>

    <h4 id="summary"><code>description</code>: the summary</h4>
    <p>What identifies the sighting and presents it: its identifier, its account in prose, what represents it where it is only cited, its tags and its sources.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>version</code></td><td>The version of the format: <code>4</code> (see Versions of the format)</td></tr>
      <tr><td><code>id</code></td><td>Which account this is, unique across every recording anywhere: the day, then who saw it (<code>"1964-04-24-ZamoraLonnie"</code>), or where for an anonymous witness (<code>"1964-04-24-Socorro"</code>). What a case names it by is not this id but its event's own (see below).</td></tr>
      <tr><td><code>description</code></td><td>The account in prose — one string, or one per language (see below)</td></tr>
      <tr><td><code>image</code>, <code>summary</code>, <code>summaryTime</code></td><td>What stands for the sighting where it is only linked to and never played: the card a shared link shows (see <a href="/docs/share/">Sharing</a>). <code>image</code> is a picture, an address (absolute, relative to the file, or an RR0 path from the site root); <code>summary</code> a sentence or two, one string or one per language. Absent, the card shows the logo and says who saw it, in which case and when, as far as the file tells. <code>summaryTime</code> is the second of the recording at which the picture of the card is photographed (0 by default: the first image), for a recording whose first image does not show the phenomenon; only the project's capture tool reads it, never the player</td></tr>
      <tr><td><code>tags</code></td><td>A list of strings, written in English: they are technical terms, and two recordings that share one have to match on it. Each reader is shown them in their own language where a translation is known, which is the case today for ${this.tags()}. The list is not closed: anything else is shown as written, and classification codes (<code>"RR3"</code>, <code>"NL"</code>) or case references (<code>"Blue Book 8729"</code>) are written as they are. One changes the replay: <code>paralysis</code> keeps the witness's view still</td></tr>
      <tr><td><code>sources</code></td><td>Where the account can be read as it was given, in the shape of an <a href="https://www.npmjs.com/package/@rr0/data">RR0 source</a>: <code>[{ type, title, authors, url, publication: { publisher, time }, index }]</code>, <code>type</code> being <code>book</code> or <code>article</code>, or nothing for a web page or a post, which is then simply its <code>url</code>. Shown in the player's <q>?</q> panel, linked when it has an address; copied unchanged into an RR0 case</td></tr>
    </table>
    </div>

    <h4 id="witness"><code>observer</code>: the witness</h4>
    <p>Who saw it, and how their account was collected: see also <a data-concept="witness" href="/docs/witness/">The witness</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>observer</code></td><td><code>{ id, title, lastName, firstNames }</code>, all optional; omit entirely for an anonymous witness. <code>id</code> is a reference to the person (on RR0, their directory: <code>"ZamoraLonnie"</code>); the other fields describe them when they have no <code>id</code> yet</td></tr>
      <tr><td><code>account</code></td><td>Who saw it and how the account travelled: <code>observerAgeYears</code> (at the time), <code>observerBirth</code> (birth date, kept in step with it), <code>observerPerception</code> (colour vision, alcohol, fatigue: only what differs from a typical witness), <code>observerOccupation</code>, <code>source</code> (how it reached whoever wrote the recording: <code>on-site</code>, <code>interview</code>, <code>telephone</code>, <code>questionnaire</code>, <code>letter</code>, <code>social-media</code>, <code>press</code>) and <code>followedUp</code> (whether the witness was gone back to afterwards), and for the evaluation methods (see <a href="https://rr0.org/science/crypto/ufo/enquete/methode/Ballester-Guasp.html">Ballester-Guasp</a>): <code>observerOccupationKind</code> (<code>student</code>, <code>worker</code>, <code>farmer</code>, <code>homemaker</code>, <code>merchant</code>, <code>business</code>, <code>employee</code>, <code>artist</code>, <code>technician</code>, <code>police</code>, <code>pilot</code>, <code>military</code>), <code>observerGraduate</code>, <code>enquiryMinutes</code> (time the investigator spent with the witness), <code>observersRelation</code> (<code>friends</code>, <code>family</code>, <code>professional</code>, <code>none</code>), <code>activity</code> (<code>leisure</code>, <code>travelling</code>, <code>cultural</code>, <code>working</code>) and <code>strangeness</code> (each of the seven factors the investigators judged, true or false: <code>appearance</code>, <code>movement</code>, <code>incongruity</code>, <code>detection</code>, <code>close</code>, <code>beings</code>, <code>traces</code>), and <code>physicalTraces</code> (the marks reported on the place, explained since or not: each an <code>id</code>, a <code>kind</code> (<code>burn</code>, <code>imprint</code>, <code>vegetation</code>, <code>soil</code>, <code>residue</code>, <code>other</code>) and a <code>title</code>)</td></tr>
    </table>
    </div>

    <h4 id="location"><code>place</code>: the location</h4>
    <p>Where it happened, and the roads the map does not have.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>place</code></td><td>Where it happened, as RR0's events write a place (<a href="https://www.npmjs.com/package/@rr0/place"><code>@rr0/place</code></a>'s <code>PlaceJson</code>): <code>{ said, name, locations: [{ lat, lng }] }</code>, <code>said</code> being where the witness said they were, in their own words (<code>"near Grenoble, rue des Alliés"</code>), and <code>name</code> the fully qualified place name the coordinates were resolved from. A search never replaces <code>said</code>: coordinates found by a geocoder are <code>derived</code>, with the geocoder as their <code>source</code> and, for a place that is an area (a town), its extent as their <code>range</code>; the witness put at the centre of such a place stands there by assumption (<code>assumed</code>)</td></tr>
      <tr><td><code>roads</code></td><td>The roads or paths the account's own plan draws, when the map does not have them: <code>[{ id, title, surface, widthM, path, source }]</code>, <code>surface</code> being <code>paved</code>, <code>gravel</code> or <code>dirt</code>, <code>path</code> the centre line as <code>[{ eastM, northM }]</code> from the witness's place at the start, and <code>source</code> the plan or survey it was read off. Read as objects of the <code>decor</code> of the kind <code>road</code>, with the same fields (<code>sizeM.widthM</code> for the width), which is how they are written back; a road of the decor can also carry its traffic (see the context fields)</td></tr>
    </table>
    </div>

    <h4 id="date"><code>time</code>: the date</h4>
    <p>When it happened and how long it lasted.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>time</code>, <code>endTime</code></td><td>The date as written in <a href="https://www.loc.gov/standards/datetime/">EDTF</a>, in the legal time of <code>utcOffsetHours</code>, as RR0's events write it: <code>"1964-04-24T17:50"</code>, <code>"1954"</code>, <code>"1948-07-24T02:45~"</code> (approximate), <code>"2025-06?"</code> (uncertain), <code>"1965-07-01%"</code> (both), <code>"19XX"</code> (a masked year), <code>"2022-21"</code> (the spring of 2022), or <code>"05:00"</code> alone for a time of day remembered without its date. Each part is optional from the right, which is how the format states “1954” or “around 05:00”. It is a subset of EDTF (level 0, these qualifiers on the whole date, masked years, seasons); <a href="https://www.npmjs.com/package/@rr0/time"><code>@rr0/time</code></a> is RR0's full EDTF model, into which UFO@home's own tooling converts a recording's dates</td></tr>
      <tr><td><code>durationSeconds</code></td><td>An alternative to <code>endTime</code>, and it wins if both are given</td></tr>
      <tr><td><code>durationText</code></td><td>The length as it was stated when it was not exact: an ISO 8601 duration with a doubt (<code>PT10M~</code>) or a range (<code>PT5M/PT10M</code>). <code>durationSeconds</code> is then the one length played at, chosen from it</td></tr>
      <tr><td><code>utcOffsetHours</code></td><td>The LEGAL time the witness's clock was on (+1 for France in 1965). Absent means it is approximated from the longitude, which cannot know legal time or a daylight-saving switch</td></tr>
      <tr><td><code>timeZone</code></td><td>The IANA zone the offset was derived from (<code>"Europe/Paris"</code>): the rule, where <code>utcOffsetHours</code> is the number it gave at that date. Only the number is read to place the sky; the zone is what lets the offset be derived again when the date changes</td></tr>
    </table>
    </div>

    <h4 id="environment"><code>decor</code>: the environment</h4>
    <p>The witness's movements and what they did, the instrument, the decor and the vehicles: see <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.en}</a>.</p>

    <h4 id="sky"><code>skyEvents</code>, <code>weatherTrack</code>: the sky</h4>
    <p>What happened in the sky, and the weather with its clouds: see <a href="/docs/format/context/#events-of-the-sky">the events of the sky</a> and <a href="/docs/format/context/#the-weather-and-its-clouds">the weather</a>.</p>

    <h4 id="phenomenon"><code>timeline</code>: the phenomenon</h4>
    <p>The shapes of the phenomenon, where they were and how large, are told instant by instant by the <a href="/docs/format/timeline/">timeline</a>. What the phenomenon may have been is a <a data-concept="reading" href="/docs/format/readings/">reading</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>timeline</code></td><td>What was seen, instant by instant: one of a sighting's most important properties, told on <a href="/docs/format/timeline/">its own page</a></td></tr>
      <tr><td><code>milestones</code></td><td>The named moments of the account, shown on the seek bar: <code>[{ t, label, note }]</code>, <code>label</code> being the letter or number the account itself uses (<code>"A"</code>, <code>"B"</code>) or a couple of words, <code>note</code> what happened then, in the account's words where possible (one string, or one per language)</td></tr>
    </table>
    </div>

    <h4 id="sound"><code>soundTrack</code>: the sound</h4>
    <p>The sound track: see <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.en}</a>.</p>

    <h4 id="pictures"><code>references</code>: the pictures</h4>
    <p>The pictures of the place laid over the scene (<code>references</code>): see <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.en}</a>.</p>

    <h2 id="several-observers-the-case">Several witnesses: the case</h2>
    <p>Each witness has a recording of their own, and a recording does not say which case it
      belongs to: an account stands on its own. What shows them together is the
      <strong>case</strong>, which names them: the
      <code>case.json</code> of an <a href="https://rr0.org">RR0</a> dossier, which states the case's
      title, date and classification, and lists everything that happened in it as
      <code>events</code>. Its events of type <code>sighting</code> are its accounts, each pointing
      at one witness's recording:</p>
    <pre data-schema="case"><code>{
  "id": "ChilesWhitted",
  "title": "Chiles et Whitted",
  "time": "1948-07-24 02:45",
  "events": [
    { "type": "event", "eventType": "sighting", "url": "observer-chiles.json" },
    { "type": "event", "eventType": "sighting", "url": "observer-whitted.json" }
  ]
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>id</code></td><td>The case's own identifier. On rr0.org it is the dossier's directory and may be left out; a case file standing alone states it</td></tr>
      <tr><td><code>title</code>, <code>time</code></td><td>The case's name, and when it happened as RR0 writes a time (<code>"1948-07-24 02:45"</code>, <code>"1954"</code>). The player names a case it opens by its title</td></tr>
      <tr><td><code>events</code></td><td>The case's chronology. Only the <code>sighting</code> ones are replayed, each by its <code>url</code>, read relative to the case file's own address (so the same case works from its dossier's page and from anywhere else); the ones marked <code>interpretationOf</code> are readings of one of them (see <a href="/docs/format/readings/#another-reading-an-interpretation-is-another-sighting">${DocsFormatReadingsPage.TITLE.en}</a>); the others (an article, a film, a confession) are RR0's ordinary events. An event bears an <code>id</code> when a reading names it, and only then: it belongs to the case, so it has to be unique among the case's events and nowhere else, and a reference is read in the file that writes it. An <code>interpretationOf</code> that no event bears is read, as it used to be, as the <code>id</code> a recording the case lists states; one that matches neither is a fault of the case, which the player reports on its console, the editor above its recordings, and the skill's <code>validate.py</code> when it is given the case file.</td></tr>
      <tr><td><code>image</code>, <code>summary</code></td><td>What a shared link to the case shows, as for a recording (see <a href="/docs/share/">Sharing</a>): a picture, and a sentence or two, one string or one per language</td></tr>
    </table>
    </div>
    <p>Give it to <code>&lt;rr0-sighting src&gt;</code> or to the player, and each witness can be
      picked from a list. One recording can be given directly, with no case, but a case with one
      sighting works the same way and names what it shows. Try it with
      <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>
      (<a href="/play/?file=https://ufoathome.org/demo-data/case-chiles-whitted.json">play it</a>).</p>

    <h2>Saying it in more than one language</h2>
    <p>A recording is handed from one reader to another, so every field an author writes can hold
      one string per language instead of one: <code>description</code>, a shape's or a decor
      object's <code>title</code>, and a milestone's <code>label</code> and <code>note</code>.</p>
    <pre data-json=""><code>{
  "description": {
    "fr": "Tout le compte rendu de Lonnie Zamora, d'un seul tenant…",
    "en": "Lonnie Zamora's whole account, of a piece…"
  }
}</code></pre>
    <p>Keys are language tags as a browser gives them (<code>fr</code>, <code>en</code>,
      <code>pt-BR</code>), and none of them is required. A plain string stays perfectly valid and
      means “in whatever language it was written in” — which every recording made before this
      is. A reader whose languages are none of the ones present gets what the file DOES have rather
      than an empty field: a missing translation must never turn something the witness said into
      something they did not.</p>
    <p>Which language a reader gets is their browser's, unless the page says otherwise: a
      <code>lang</code> on the element itself, or on anything around it, is taken first — an
      article that declares its own language has already stated what language its reader is reading
      it in. The browser's list is what follows, so declaring one forces a choice without throwing
      away the others.</p>
    <p>The editor shows one language, the reader's own, and writing back touches only that one —
      so opening a file in the other language and typing is how a translation gets added, and one
      author cannot delete another's.</p>

        ${this.further("en")}

    <h2>Checking a file</h2>
    <p>The format is also published as a <a href="${new URL(FormatVersion.schemaUrl("sighting")).pathname}">JSON Schema</a>,
      generated from the same types as the player: every key it knows, what each may hold, and the
      words a closed list accepts. A misspelt key or an unknown value fails it. It says nothing
      about what may be left out, which is a question of meaning this page answers. To see the
      result, open the file in <a href="/play/">the player</a>, from a link, or
      from your disk with the pictures and models it names. The player checks it the same way on
      loading, and says what it could not play as written behind a ⚠ over the picture: a key
      nothing reads, a word outside its list, and what it had to make up because a shape's first
      keyframe left it out (a field held from the keyframe before is the <a href="#four-rules-that-decide-what-a-file-means">first of the four rules</a> below, not a
      problem).</p>

    <h3>Versions of the format</h3>
    <p>A file states the version of its format in <code>version</code>: <code>4</code> since 2026-11. It is the version of the FORMAT, not of UFO@home: adding a field does not change
      it, since a player ignores what it does not know. It changes only the day a field changes meaning or shape.</p>
    <p>A player reads ONE version and refuses any other, newer or older, with a message saying so, rather than playing
      something the file does not say. Older versions are not converted as a file is read: a file written in one is brought
      forward by a tool, <code>scripts/migrate-recordings.ts</code>, outside the player, and a file shared under an older
      version goes on playing because a share pins the UFO@home that reads it (see <a href="/docs/share/">Sharing</a>).</p>
    <p>What each version changed, which is what that tool knows. Version 2 writes <code>time</code> and
      <code>endTime</code> as EDTF text instead of the fields of a date (<code>{ "year": 1964, "month": 4, … }</code>), and
      <code>place</code> as one place instead of a list of locations each with its own name, so that a recording and an event
      of RR0 say “when” and “where” alike. Version 3 says whom every event is about by an id (<code>who</code>, see the events in
      <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.en}</a>), and writes a group of shapes as <code>{ id, members }</code> instead of the list of its members; the shapes a
      <code>blink</code> listed in its <code>parts</code> become a group of their own. Version 4 calls <code>snapshots</code> what version 3 called <code>frozen</code>, since what it holds is a copy of what the sources answered, not the original frozen somewhere. Version 5 says the vehicle the observer rode as a vehicle of the decor the observer sits in, where version 4 had a <code>vehicle</code> field for it, not drawn: one vehicle, set in one place, the observer inside it or outside.</p>
    <p>Each version has its own schema, at an address that names it:
      <code>https://ufoathome.org/schema/5/sighting.schema.json</code> (and
      <code>case.schema.json</code>, <code>interview.schema.json</code> beside it).
      <code>/sighting.schema.json</code> is always the current version. A file may name the one it
      was written against in <code>"$schema"</code>, which editors such as VS Code use to check it
      as it is typed; the player does not read it.</p>

    <h2 id="larger-ones-to-read">Larger example files to read</h2>
    <p>Every demo on this site is a plain file you can open. These eight are the ones worth reading
      to see how a real recording is put together:</p>
    <div class="table-scroll">
    <table>
      <tr><th>File</th><th>What to look at in it</th></tr>
      <tr><td><a href="/demo-data/observer-chiles.json"><code>observer-chiles.json</code></a></td><td>A real case: one witness, one of the two recordings that <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a> lists, eight keyframes, a looked-up <code>weatherTrack</code> with its <code>weatherSource</code></td></tr>
      <tr><td><a href="/demo-data/sky-test-halos.json"><code>sky-test-halos.json</code></a></td><td>No phenomenon at all: a sky set once (a single <code>weatherTrack</code> keyframe, a cirrostratus veil and its crystals' alignment), photographed through an <code>instrument</code>, a phone, whose <code>observerTrack</code> pans, tilts, rolls and zooms, and moves the lens's ghosts with it</td></tr>
      <tr><td><a href="/demo-data/sky-test-clouds.json"><code>sky-test-clouds.json</code></a></td><td>Three cloud layers with metre-based altitude, thickness, size, density and wind, evolving on the weather timeline — and in the first one an <code>instances</code> entry: one cloud of the field, placed and sized in metres, that grows and darkens over the two minutes</td></tr>
      <tr><td><a href="/demo-data/sky-test-aircraft.json"><code>sky-test-aircraft.json</code></a></td><td>An <code>instrument</code>, an <code>exposureSeconds</code> and an <code>iso</code>, and a <code>decor</code> aircraft with a <code>track</code> and nine <code>lights</code> at their real flash rates, landing lights included</td></tr>
      <tr><td><a href="/demo-data/sky-test-reentry.json"><code>sky-test-reentry.json</code></a></td><td>No phenomenon: <code>skyEvents</code> holding one of <code>reentries</code>, the launcher of Zond 4 breaking up over Kentucky in 1968, its path derived and its timing, heights and brightness assumed, each value with its provenance</td></tr>
      <tr><td><a href="/demo-data/observer-csg2-falcon.json"><code>observer-csg2-falcon.json</code></a></td><td>Ron Lee's account (SeeSat-L) of the upper stage that launched CSG-2 (Falcon 9, 31 January 2022), seen from Falcon, Colorado, braking out of orbit and venting its tanks while it spun: <code>skyEvents</code> holding one of <code>launches</code> with <code>jets</code>, the orbit from CSG-2's own Space-Track elements, the burn, the vents and the spin assumed with their provenance; one of the three views of <a href="/demo-data/case-csg2.json"><code>case-csg2.json</code></a>, the others its ascent from Nassau and its end from Oklahoma City, witnesses assumed</td></tr>
      <tr><td><a href="/demo-data/sky-test-laser-meudon.json"><code>sky-test-laser-meudon.json</code></a></td><td>No phenomenon: <code>skyEvents</code> holding one of <code>beams</code>, the 10 W green laser the Paris Observatory shot from its dome of Meudon to its dome of Paris on 9 October 2026, seen from the park at Meudon, the emitter's height and the spread assumed with their provenance and the light computed</td></tr>
      <tr><td><a href="/demo-data/instrument-instamatic.json"><code>instrument-instamatic.json</code></a></td><td>The same sighting as <code>observer-socorro.json</code>, changed in one field. Diff the two</td></tr>
    </table>
    </div>

    <h2>Four rules that decide what a file means</h2>
    <ul class="plain">
      <li><strong>Discrete fields are held, continuous ones are blended.</strong> A shape left out of
        a later keyframe stays as it was, and so does any field a keyframe leaves out of a shape it
        does restate: a keyframe that only gives a new <code>aim</code> moves the shape and keeps
        everything else (restating <code>bounds</code> without <code>aim</code> or
        <code>angular</code> is taken as moving it by its pixels); one whose first keyframe is at five seconds is already
        painted, in that state, from zero. To make something stop being visible, keyframe it at
        <code>transparency: 1</code>; or, its keyframes left as they are, say it as
        an event about it: <code>{ eventType: "vanish", who: sourceId, t }</code>, and <code>appear</code> for what comes
        back or is not there yet, at once at <code>t</code>, or gradually up to <code>until</code>.</li>
      <li><strong>Angles only.</strong> No real size and no real distance is stored anywhere. Metres
        are derived, as inequalities, from what the phenomenon was stated to pass behind or in front of
        (<code>decor[].occludesSourceIds</code>).</li>
      <li><strong>Declared outranks deduced.</strong> <code>occludesSourceIds</code> records statements by the witness. Nothing in this format
        <em>can</em> deduce them: it describes an appearance on a field of view, not a position in
        space.</li>
      <li><strong>Absent is not zero.</strong> No sound track means nobody was asked;
        <code>kind: "none"</code> means the witness reported hearing nothing. The same distinction
        runs through the weather and the ice cloud.</li>
    </ul>
    <p class="small">This page is the reference for the format. The reasoning behind each field is in
      the doc comments of its type, which the excerpts above complete with, and in the
      <a href="https://github.com/RR0/UfoAtHome">source</a>.</p>
  </div>
</section>
`
  }

  private fr(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
        <p>Dans UFO@home, il existe deux types d'observations : celle que rapporte le témoin, et celles que théorisent les enquêteurs, les <a data-concept="reading" href="/docs/format/readings/">lectures</a>. Toutes deux débouchent sur des simulations, qui les confrontent au réel, c'est-à-dire aux circonstances connues, simulées elles aussi.</p>
    <div class="uses">
${this.useCases.grid(this.useCases.observationCards("fr"))}
    </div>

    <h2>Le fichier d'observation (avancé)</h2>
    <p>Qu'elle représente un témoignage ou une lecture (une interprétation) de celui-ci, une observation dispose de propriétés qui permettent de la représenter. Ces propriétés peuvent être exportées dans un fichier texte (JSON) chez vous, ou publiées sur un serveur de votre choix où un lecteur ou éditeur de UFO@home pourra les lire.</p>

    <h3 id="a-whole-file">Exemple</h3>
    <p>Voici le plus petit enregistrement qui dise encore quelque chose : un ovale silencieux traversant
      le ciel en douze secondes, à une date réelle et en un lieu réel. Tout le reste du format est
      facultatif, et chaque ligne de ce qui suit a son utilité :</p>
    <pre data-json=""><code>${this.escape(this.example)}</code></pre>
    <p class="small">Pour le modifier et le voir jouer, collez-le dans <a href="/edit/">l'éditeur</a>,
      qui complète sur chaque clé du format, propose les mots que chacune accepte, et dit
      ce que le modèle en dit.</p>
    <p>C'est <a href="/demo-data/example-minimal.json"><code>/demo-data/example-minimal.json</code></a>
      sur ce site : vous pouvez le récupérer, et
      <a href="/play/?file=https://ufoathome.org/demo-data/example-minimal.json">le jouer</a> avant d'y toucher.
      Remarquez que <code>angular</code> et <code>bounds</code> y figurent tous deux : l'angle est ce
      que le fichier SIGNIFIE, et les pixels en sont recalculés au chargement : écrivez l'angle, et
      une estimation erronée des pixels sera corrigée pour vous.</p>

    <h3>Qualification des valeurs</h3>
    <p>Toute valeur d'un enregistrement peut s'écrire nue, ce qui veut dire que le témoin l'a dite, ou enveloppée de ce d'où elle vient :</p>
    <pre data-json=""><code>{
  "durationSeconds": {
    "value": 15,
    "basis": "derived",
    "rationale": "13 à 18 s dans la synthèse de l'enquêteur ; le milieu retenu"
  }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Signification</th></tr>
      <tr><td><code>value</code></td><td>La valeur elle-même, telle qu'elle s'écrirait nue</td></tr>
      <tr><td><a href="#basis"><code>basis</code></a></td><td>Quel type de valeur c'est</td></tr>
      <tr><td><code>rationale</code></td><td>Pourquoi, ou comment elle a été établie : une chaîne, ou une par langue (<code>{ "fr": "…", "en": "…" }</code>), car un rapport sur le cas se lit dans la langue de son lecteur</td></tr>
      <tr><td><a href="#source"><code>source</code></a></td><td>Sur quoi elle repose, ce qu'on irait regarder</td></tr>
      <tr><td><a href="#how"><code>how</code></a></td><td>Comment le témoin l'a obtenue, ce qui décide de combien elle peut s'écarter</td></tr>
      <tr><td><code>range</code></td><td>Jusqu'où ce qu'on sait la laisse aller : le plus petit et le plus grand d'un nombre (<code>[50, 52]</code>), <code>null</code> du côté que rien ne borne (<code>[350, null]</code>), ou l'intervalle EDTF d'une date (<code>"1976-06/1976-07"</code>). Une lecture peut déplacer la valeur à l'intérieur, et contredit ce qu'on sait au-delà. Sans lui, une valeur dite ou déduite est ce qu'on sait, une valeur supposée est libre</td></tr>
    </table>
    </div>
    <h4 id="basis"><code>basis</code> : le type de valeur</h4>
    <p>Les valeurs de <code>basis</code>, de la plus indépendante du récit à la plus libre :</p>
    <div class="table-scroll">
    <table>
      <tr><th>Valeur</th><th>Signification</th></tr>
      <tr><td><code>established</code></td><td>Fixée hors de l'observation et de la reconstitution : un document, un registre, un relevé, une mesure faite par d'autres hors de l'événement (un radar, une orbite publiée) ; <code>rationale</code> la nomme</td></tr>
      <tr><td><code>measured</code></td><td>Lue sur un instrument pendant l'observation, par le témoin ou l'enquêteur : une horloge, une boussole, une jauge, une photo</td></tr>
      <tr><td><code>stated</code></td><td>Dite par le témoin : ce que veut dire une valeur nue</td></tr>
      <tr><td><code>derived</code></td><td>Déduite de ce qui a été dit et de quelque chose de vérifiable (la largeur d'une route, une carte, un dessin coté) ; <code>rationale</code> donne le calcul</td></tr>
      <tr><td><code>assumed</code></td><td>Choisie pour que la reconstitution ait une valeur, là où rien ne la fixe : <code>rationale</code> dit pourquoi, <code>source</code> d'où la supposition est tirée. La liste de ce qu'il faut redemander au témoin ou au dossier</td></tr>
      <tr><td><code>fitted</code></td><td>Déplacée, dans les limites de ce qu'on sait, pour voir si une hypothèse peut convenir (<code>rationale</code> dit laquelle). Rien n'est jamais confronté à elle : la déplacer n'est pas une contradiction, s'accorder avec elle n'est pas un résultat</td></tr>
    </table>
    </div>
    <p>Une lecture est jugée contre toute valeur qui n'est ni <code>assumed</code> ni <code>fitted</code> : si elle doit la changer au-delà de son <code>range</code>, c'est une contradiction. Une valeur <code>assumed</code> ou <code>fitted</code>, elle, peut être déplacée librement.</p>
    <p>L'ordre de ce tableau dit à quel point une valeur est indépendante du récit, pas à quel point elle est précise : un registre peut être vague, une heure lue au poignet exacte. Sa précision se dit par <code>range</code>.</p>
    <p>Une valeur <code>measured</code> ou <code>established</code> ne doit rien à la mémoire du témoin : on lui applique l'erreur de sa lecture, pas une loi de perception. Quand son <code>range</code> donne ses deux bornes, c'est ce que vaut l'instrument, et c'est lui qui compte. Sinon, ce à quoi se lit l'instrument que nomme son <code>how</code>, d'après les sources (aucune n'a été mesurée sur des témoins ; une graduation lue à sa plus petite marque l'est à une demi-marque près, JCGM 100:2008, le GUM) :</p>
    <ul>
      <li>une heure lue sur une horloge ou une montre (<code>clock</code>), à la minute : à une demi-minute près. L'écart de l'horloge elle-même n'y est pas, faute de chiffre qui le dise : il va dans le <code>range</code> ;</li>
      <li>une hauteur : un clinomètre (<code>clinometer</code>) au quart de degré (spécification du Suunto PM-5), un téléphone (<code>phone</code>) à 1,7° (Lee 2013) ;</li>
      <li>un cap : une boussole (<code>compass</code>) graduée tous les 2° à 1° près, un téléphone à 12° sans calibration (IPIN 2013 ; 2,6° dehors une fois calibré, Lee 2013). Une déclinaison magnétique ignorée s'y ajoute ;</li>
      <li>un <code>instrument</code> non nommé : le plus large de son type, car ne pas savoir lequel c'était, c'est n'en savoir pas plus que du pire ;</li>
      <li>une taille angulaire mesurée sur une image : un élément de ce que l'instrument résout à ce champ, et seulement une borne en dessous. Sans résolution connue (à l'œil, ou sur une image sans cadrage), un cinquième : une convention, qu'aucune source ne chiffre.</li>
    </ul>
    <h4 id="source"><code>source</code> : ce sur quoi elle repose</h4>
    <p>Les types de <code>source</code>, un seul à la fois (aucun pour une valeur <code>fitted</code>, ajustée par l'auteur d'une lecture pour tester une hypothèse, ce qui dit d'où elle vient ; pour une valeur <code>assumed</code>, ce dont la supposition est tirée) :</p>
    <div class="table-scroll">
    <table>
      <tr><th>Type</th><th>Champs</th></tr>
      <tr><td><code>said</code></td><td><code>{ interview, segment, range }</code> : le passage d'une interview du cas, <code>interview</code> étant l'<code>id</code> de cet événement et <code>segment</code> le tour de parole. Une valeur que le témoin a corrigée cite l'interview la plus récente, les autres la première : ce qui a changé se lit dans ce que cite chaque valeur</td></tr>
      <tr><td><code>document</code></td><td><code>at</code> (une page, le numéro d'une question) et <code>url</code></td></tr>
      <tr><td><code>picture</code></td><td>L'<code>id</code> de l'image de l'enregistrement sur laquelle elle a été mesurée</td></tr>
      <tr><td><code>tool</code></td><td>Ce qui l'a mesurée ou calculée : IPACO, QGIS, un théodolite</td></tr>
    </table>
    <p>Un <code>basis</code> ne va pas avec toute <code>source</code> : une valeur <code>established</code> ne repose jamais sur <code>said</code>, puisque ce que le témoin a dit est le récit lui-même. Elle est <code>stated</code>, ou <code>derived</code> quand elle en est tirée. Une valeur <code>fitted</code> ne nomme pas non plus de source. L'éditeur propose <code>stated</code> quand un passage est choisi pour l'une ou l'autre, et le validateur signale les deux paires.</p>
    </div>
    <h4 id="how"><code>how</code> : comment le témoin l'a obtenue</h4>
    <p>Les valeurs de <code>how</code>, selon le type de valeur :</p>
    <div class="table-scroll">
    <table>
      <tr><th>Type de valeur</th><th>Valeurs</th></tr>
      <tr><td>Heure ou durée</td><td><code>clock</code>, <code>anchored</code> (à un événement), <code>estimated</code></td></tr>
      <tr><td>Taille</td><td><code>shown-on-the-spot</code>, <code>arm-length-gauge</code>, <code>recalled-object</code> (« comme la pleine Lune » : comparée à une chose connue, pas estimée à bout de bras, ce qu'un témoin surestime de trois à quatre fois)</td></tr>
      <tr><td>Hauteur</td><td><code>clinometer</code>, <code>phone</code>, <code>instrument</code> (non nommé), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Cap</td><td><code>compass</code>, <code>phone</code>, <code>instrument</code> (non nommé), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Distance</td><td><code>occlusion</code>, <code>known-size</code>, <code>triangulation</code>, <code>estimated</code></td></tr>
    </table>
    </div>
    <p>Dans l'éditeur, tout cela s'écrit dans la fenêtre de la pastille de base de la valeur. Les passages proposés sont les interviews du cas, les images celles de l'enregistrement. Les objets suivis dans une vidéo (Photos, <em>Objets de la vidéo</em>) s'écrivent avec leur première direction et leur taille <code>measured</code>, la vidéo nommée dans la justification.</p>

    <h3>Sections</h3>
    <p>Les sections du fichier sont décrites ci-après une par une, dans l'ordre des onglets de l'éditeur. Chacune a pour titre la propriété du fichier (ou les propriétés) qui en porte l'essentiel, et réunit les champs d'un même sujet ; dans le fichier, tous ces champs sont au même niveau.</p>

    <h4 id="summary"><code>description</code> : le résumé</h4>
    <p>Ce qui identifie l'observation et la présente : son identifiant, son récit en prose, ce qui la représente là où elle est seulement citée, ses tags et ses sources.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>version</code></td><td>La version du format : <code>4</code> (voir Versions du format)</td></tr>
      <tr><td><code>id</code></td><td>L'identifiant de ce compte rendu, unique parmi tous les enregistrements : le jour, puis qui l'a vu (<code>"1964-04-24-ZamoraLonnie"</code>), ou le lieu pour un témoin anonyme (<code>"1964-04-24-Socorro"</code>). Un dossier ne le désigne pas par cet id, mais par l'id de l'événement qui le liste (voir plus bas).</td></tr>
      <tr><td><code>description</code></td><td>Le récit en prose — une chaîne, ou une par langue (voir plus bas)</td></tr>
      <tr><td><code>image</code>, <code>summary</code>, <code>summaryTime</code></td><td>Ce qui représente l'observation là où elle est seulement citée, sans être jouée : la carte qu'affiche un lien partagé (voir <a href="/docs/share/">Partager</a>). <code>image</code> est une image, une adresse (absolue, relative au fichier, ou un chemin RR0 depuis la racine du site) ; <code>summary</code> une phrase ou deux, une chaîne ou une par langue. S'ils sont absents, la carte montre le logo et dit qui l'a vue, dans quel dossier et quand, pour autant que le fichier le dise. <code>summaryTime</code> est la seconde de l'enregistrement à laquelle est capturée l'image de la carte (0 par défaut : la première image), pour un enregistrement dont la première image ne montre pas le phénomène ; seul l'outil de capture du projet le lit, jamais le lecteur</td></tr>
      <tr><td><code>tags</code></td><td>Une liste de chaînes, écrites en anglais : ce sont des termes techniques, et deux enregistrements qui portent le même tag doivent l'écrire à l'identique. Chacun les voit dans sa langue lorsqu'une traduction est connue, ce qui est le cas aujourd'hui de ${this.tags()}. La liste n'est pas fermée : tout autre tag est affiché tel qu'écrit, et les codes de classement (<code>"RR3"</code>, <code>"NL"</code>) ou les références de dossier (<code>"Blue Book 8729"</code>) s'écrivent tels quels. Un seul change le rejeu : <code>paralysis</code> immobilise la vue du témoin</td></tr>
      <tr><td><code>sources</code></td><td>Où lire le récit tel qu'il a été donné, sous la forme d'une <a href="https://www.npmjs.com/package/@rr0/data">source RR0</a> : <code>[{ type, title, authors, url, publication: { publisher, time }, index }]</code>, <code>type</code> valant <code>book</code> ou <code>article</code>, ou absent pour une page web ou un post, qui se réduit alors à son <code>url</code>. Affichées dans le panneau <q>?</q> du lecteur, en lien quand elles ont une adresse ; reprises telles quelles dans un dossier RR0</td></tr>
    </table>
    </div>

    <h4 id="witness"><code>observer</code> : le témoin</h4>
    <p>Qui l'a vu, et comment son récit a été recueilli : voir aussi <a data-concept="witness" href="/docs/witness/">Le témoin</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>observer</code></td><td><code>{ id, title, lastName, firstNames }</code>, tous facultatifs ; à omettre entièrement pour un témoin anonyme. <code>id</code> est une référence à la personne (sur RR0, son répertoire : <code>"ZamoraLonnie"</code>) ; les autres champs la décrivent quand elle n'a pas encore d'<code>id</code></td></tr>
      <tr><td><code>account</code></td><td>Qui l'a vu et comment le récit a circulé : <code>observerAgeYears</code> (à l'époque), <code>observerBirth</code> (date de naissance, tenue en accord avec l'âge), <code>observerPerception</code> (vision des couleurs, alcool, fatigue : seulement ce qui diffère d'un témoin typique), <code>observerOccupation</code>, <code>source</code> (comment le récit est parvenu à l'auteur de l'enregistrement : <code>on-site</code>, <code>interview</code>, <code>telephone</code>, <code>questionnaire</code>, <code>letter</code>, <code>social-media</code>, <code>press</code>) et <code>followedUp</code> (si le témoin a été revu ensuite), et pour les méthodes d'évaluation (voir <a href="https://rr0.org/science/crypto/ufo/enquete/methode/Ballester-Guasp.html">Ballester-Guasp</a>) : <code>observerOccupationKind</code> (<code>student</code>, <code>worker</code>, <code>farmer</code>, <code>homemaker</code>, <code>merchant</code>, <code>business</code>, <code>employee</code>, <code>artist</code>, <code>technician</code>, <code>police</code>, <code>pilot</code>, <code>military</code>), <code>observerGraduate</code>, <code>enquiryMinutes</code> (temps passé par l'enquêteur avec le témoin), <code>observersRelation</code> (<code>friends</code>, <code>family</code>, <code>professional</code>, <code>none</code>), <code>activity</code> (<code>leisure</code>, <code>travelling</code>, <code>cultural</code>, <code>working</code>) et <code>strangeness</code> (chacun des sept facteurs jugés par les enquêteurs, vrai ou faux : <code>appearance</code>, <code>movement</code>, <code>incongruity</code>, <code>detection</code>, <code>close</code>, <code>beings</code>, <code>traces</code>), et <code>physicalTraces</code> (les traces rapportées sur place, expliquées depuis ou non : pour chacune un <code>id</code>, un <code>kind</code> (<code>burn</code>, <code>imprint</code>, <code>vegetation</code>, <code>soil</code>, <code>residue</code>, <code>other</code>) et un <code>title</code>)</td></tr>
    </table>
    </div>

    <h4 id="location"><code>place</code> : le lieu</h4>
    <p>Où cela s'est passé, et les routes que la carte n'a pas.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>place</code></td><td>Où cela s'est passé, comme les événements de RR0 écrivent un lieu (le <code>PlaceJson</code> de <a href="https://www.npmjs.com/package/@rr0/place"><code>@rr0/place</code></a>) : <code>{ said, name, locations: [{ lat, lng }] }</code>, <code>said</code> étant l'endroit où le témoin dit s'être trouvé, dans ses mots (<code>"près de Grenoble, rue des Alliés"</code>), et <code>name</code> le nom qualifié depuis lequel les coordonnées ont été résolues. Une recherche ne remplace jamais <code>said</code> : des coordonnées trouvées par un géocodeur sont <code>derived</code>, avec le géocodeur pour <code>source</code> et, pour un lieu qui est une étendue (une ville), cette étendue pour <code>range</code> ; le témoin placé au centre d'un tel lieu s'y trouve par supposition (<code>assumed</code>)</td></tr>
      <tr><td><code>roads</code></td><td>Les routes ou chemins que dessine le plan du récit, quand la carte ne les a pas : <code>[{ id, title, surface, widthM, path, source }]</code>, <code>surface</code> valant <code>paved</code>, <code>gravel</code> ou <code>dirt</code>, <code>path</code> étant l'axe en <code>[{ eastM, northM }]</code> depuis le lieu du témoin au départ, et <code>source</code> le plan ou le relevé d'où il est tiré. Lues comme des objets du <code>decor</code> de type <code>road</code>, avec les mêmes champs (<code>sizeM.widthM</code> pour la largeur), et réécrites ainsi ; une route du décor peut aussi porter sa circulation (voir les champs de contexte)</td></tr>
    </table>
    </div>

    <h4 id="date"><code>time</code> : la chronologie</h4>
    <p>Quand cela s'est passé et combien de temps cela a duré.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>time</code>, <code>endTime</code></td><td>La date écrite en <a href="https://www.loc.gov/standards/datetime/">EDTF</a>, à l'heure légale de <code>utcOffsetHours</code>, comme l'écrivent les événements de RR0 : <code>"1964-04-24T17:50"</code>, <code>"1954"</code>, <code>"1948-07-24T02:45~"</code> (approximative), <code>"2025-06?"</code> (incertaine), <code>"1965-07-01%"</code> (les deux), <code>"19XX"</code> (une année masquée), <code>"2022-21"</code> (le printemps 2022), ou <code>"05:00"</code> seul pour une heure dont on a oublié la date. Chaque partie est facultative en partant de la droite : c'est ainsi que le format énonce « 1954 » ou « vers 05:00 ». C'est un sous-ensemble d'EDTF (niveau 0, ces qualificatifs sur la date entière, années masquées, saisons) ; <a href="https://www.npmjs.com/package/@rr0/time"><code>@rr0/time</code></a> est le modèle EDTF complet de RR0, dans lequel l'outillage d'UFO@home convertit les dates d'un enregistrement</td></tr>
      <tr><td><code>durationSeconds</code></td><td>Une alternative à <code>endTime</code>, et c'est elle qui l'emporte si les deux sont là</td></tr>
      <tr><td><code>durationText</code></td><td>La durée telle qu'elle a été énoncée quand elle n'était pas exacte : une durée ISO 8601 avec un doute (<code>PT10M~</code>) ou une plage (<code>PT5M/PT10M</code>). <code>durationSeconds</code> est alors la seule durée rejouée, choisie d'après cet énoncé</td></tr>
      <tr><td><code>utcOffsetHours</code></td><td>Le décalage de l'heure LÉGALE qu'indiquait la montre du témoin (+1 pour la France en 1965). S'il est absent, il est estimé d'après la longitude, qui ne peut connaître ni l'heure légale ni un changement d'heure</td></tr>
      <tr><td><code>timeZone</code></td><td>Le fuseau IANA d'où le décalage a été tiré (<code>"Europe/Paris"</code>). Le fuseau est la règle, et <code>utcOffsetHours</code> le nombre que cette règle donnait à cette date. Seul le nombre sert à placer le ciel ; le fuseau permet de recalculer le décalage quand la date change</td></tr>
    </table>
    </div>

    <h4 id="environment"><code>decor</code> : le décor</h4>
    <p>Les déplacements du témoin et ce qu'il a fait, l'instrument, le décor et les véhicules : voir <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.fr}</a>.</p>

    <h4 id="sky"><code>skyEvents</code>, <code>weatherTrack</code> : le ciel</h4>
    <p>Ce qui s'est passé dans le ciel, et la météo avec ses nuages : voir <a href="/docs/format/context/#events-of-the-sky">les événements du ciel</a> et <a href="/docs/format/context/#the-weather-and-its-clouds">la météo</a>.</p>

    <h4 id="phenomenon"><code>timeline</code> : le phénomène</h4>
    <p>Les formes du phénomène, leur place et leur taille, sont dites instant par instant par la <a href="/docs/format/timeline/">timeline</a>. Ce que le phénomène a pu être est une <a data-concept="reading" href="/docs/format/readings/">lecture</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>timeline</code></td><td>Ce qui a été vu, instant par instant : l'une des propriétés les plus importantes d'une observation, décrite sur <a href="/docs/format/timeline/">sa propre page</a></td></tr>
      <tr><td><code>milestones</code></td><td>Les moments nommés du récit, affichés sur la barre de lecture : <code>[{ t, label, note }]</code>, <code>label</code> étant la lettre ou le numéro qu'utilise le récit lui-même (<code>"A"</code>, <code>"B"</code>) ou deux ou trois mots, <code>note</code> ce qui s'est passé alors, dans les mots du récit si possible (une chaîne, ou une par langue)</td></tr>
    </table>
    </div>

    <h4 id="sound"><code>soundTrack</code> : le son</h4>
    <p>La piste sonore : voir <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.fr}</a>.</p>

    <h4 id="pictures"><code>references</code> : les photos</h4>
    <p>Les photos des lieux posées sur la scène (<code>references</code>) : voir <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.fr}</a>.</p>

    <h2>Plusieurs témoins : le dossier</h2>
    <p>Chaque témoin a son propre enregistrement, et un enregistrement ne dit pas à quel dossier il
      appartient : un compte rendu se suffit à lui-même. Ce qui les montre ensemble est le
      <strong>dossier</strong>, qui les désigne :
      le <code>case.json</code> d'un dossier <a href="https://rr0.org">RR0</a>, qui énonce le titre,
      la date et la classification du dossier, et liste tout ce qui lui est arrivé en
      <code>events</code>. Ses événements de type <code>sighting</code> sont ses comptes rendus, chacun
      pointant vers l'enregistrement d'un témoin :</p>
    <pre data-schema="case"><code>{
  "id": "ChilesWhitted",
  "title": "Chiles et Whitted",
  "time": "1948-07-24 02:45",
  "events": [
    { "type": "event", "eventType": "sighting", "url": "observer-chiles.json" },
    { "type": "event", "eventType": "sighting", "url": "observer-whitted.json" }
  ]
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>id</code></td><td>L'identifiant du dossier lui-même. Sur rr0.org c'est le répertoire du dossier, et il peut être omis ; un fichier de dossier isolé l'énonce</td></tr>
      <tr><td><code>title</code>, <code>time</code></td><td>Le nom du dossier, et sa date comme RR0 l'écrit (<code>"1948-07-24 02:45"</code>, <code>"1954"</code>). Le lecteur nomme un dossier qu'il ouvre par son titre</td></tr>
      <tr><td><code>events</code></td><td>La chronologie du dossier. Seuls les <code>sighting</code> sont rejoués, chacun par son <code>url</code>, lue relativement à l'adresse du fichier de dossier (si bien que le même dossier marche depuis la page de son dossier comme depuis n'importe où) ; ceux marqués <code>interpretationOf</code> sont des lectures de l'un d'eux (voir <a href="/docs/format/readings/#another-reading-an-interpretation-is-another-sighting">${DocsFormatReadingsPage.TITLE.fr}</a>) ; les autres (un article, un film, un aveu) sont les événements ordinaires de RR0. Un événement ne porte un <code>id</code> que si une lecture le désigne. Cet <code>id</code> appartient au dossier : il doit être unique parmi les événements du dossier, et seulement là, et une référence à cet <code>id</code> se cherche dans le fichier où elle est écrite. Un <code>interpretationOf</code> qui n'est l'<code>id</code> d'aucun événement est lu, comme autrefois, comme l'<code>id</code> déclaré par l'un des enregistrements que liste le dossier ; s'il ne correspond à aucun des deux, c'est une erreur du dossier, que signalent le lecteur sur sa console, l'éditeur au-dessus de ses enregistrements, et le <code>validate.py</code> du skill quand on lui donne le fichier du dossier.</td></tr>
      <tr><td><code>image</code>, <code>summary</code></td><td>Ce que montre un lien partagé vers le dossier, comme pour un enregistrement (voir <a href="/docs/share/">Partager</a>) : une image, et une phrase ou deux, une chaîne ou une par langue</td></tr>
    </table>
    </div>
    <p>Donnez-le à <code>&lt;rr0-sighting src&gt;</code> ou au lecteur, et chaque témoin se choisit
      dans une liste. Un enregistrement peut être donné directement, sans dossier, mais un dossier à
      un seul compte rendu marche de la même façon et nomme ce qu'il montre. Essayez avec
      <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>
      (<a href="/play/?file=https://ufoathome.org/demo-data/case-chiles-whitted.json">le jouer</a>).</p>

    <h2>Un texte en plusieurs langues</h2>
    <p>Un enregistrement se transmet d'un lecteur à un autre : chaque champ écrit par un auteur peut
      donc porter une chaîne par langue au lieu d'une seule — <code>description</code>, le
      <code>title</code> d'une forme ou d'un élément de décor, le <code>label</code> et la
      <code>note</code> d'un repère.</p>
    <pre data-json=""><code>{
  "description": {
    "fr": "Tout le compte rendu de Lonnie Zamora, d'un seul tenant…",
    "en": "Lonnie Zamora's whole account, of a piece…"
  }
}</code></pre>
    <p>Les clés sont des étiquettes de langue telles qu'un navigateur les donne (<code>fr</code>,
      <code>en</code>, <code>pt-BR</code>), et aucune n'est obligatoire. Une chaîne simple reste
      parfaitement valide et signifie « dans la langue où cela a été écrit » : c'est le cas de tout
      enregistrement écrit avant cette possibilité. Une personne dont aucune des langues ne figure dans le fichier reçoit ce que le
      fichier contient, plutôt qu'un champ vide : une traduction manquante ne doit jamais transformer ce
      qu'un témoin a dit en ce qu'il n'a pas dit.</p>
    <p>La langue affichée est celle du navigateur, sauf si la page en indique une autre : un attribut
      <code>lang</code> sur l'élément lui-même, ou sur un élément qui le contient, passe en premier (un
      article qui déclare sa langue a déjà dit dans quelle langue on le lit). Les langues du
      navigateur viennent ensuite : déclarer une langue impose donc un premier choix sans exclure les autres.</p>
    <p>L'éditeur montre une seule langue, celle de la personne qui l'utilise, et n'écrit que dans celle-là :
      pour ajouter une traduction, on ouvre donc le fichier dans l'autre langue et on tape le texte, et un auteur
      ne peut pas effacer la traduction d'un autre.</p>

        ${this.further("fr")}

    <h2>Vérifier un fichier</h2>
    <p>Le format est aussi publié en <a href="${new URL(FormatVersion.schemaUrl("sighting")).pathname}">JSON Schema</a>, engendré
      depuis les mêmes types que le lecteur : toutes les clés qu'il connaît, ce que chacune peut
      contenir, et les mots qu'accepte une liste fermée. Une clé mal orthographiée ou une valeur
      inconnue y échoue. Il ne dit rien de ce qui peut être omis, question de sens à laquelle répond
      cette page. Pour voir le résultat, ouvrez le fichier dans <a href="/play/">le lecteur</a>,
      depuis un lien, ou depuis votre disque avec les images et modèles qu'il nomme.
      Le lecteur le vérifie de la même façon au chargement, et signale, derrière un ⚠ sur l'image, ce
      qu'il n'a pas pu jouer tel qu'écrit : une clé que rien ne lit, un mot hors de sa liste, et ce
      qu'il a dû inventer parce que la première keyframe d'une forme l'omettait (un champ repris
      de la keyframe précédente relève de la <a href="#four-rules-that-decide-what-a-file-means">première des quatre règles</a> plus bas, ce n'est pas un problème).</p>

    <h3>Versions du format</h3>
    <p>Un fichier indique la version de son format dans <code>version</code> : <code>4</code> depuis novembre 2026. C'est la version du FORMAT, pas celle d'UFO@home : ajouter un champ ne la
      change pas, puisqu'un lecteur ignore ce qu'il ne connaît pas. Elle ne change que le jour où un champ change de sens ou de forme.</p>
    <p>Un lecteur lit UNE seule version et refuse toute autre, plus récente comme plus ancienne, avec un message qui le dit,
      plutôt que de jouer autre chose que ce que dit le fichier. Les anciennes versions ne sont pas converties à la lecture :
      un fichier écrit dans l'une d'elles se remonte avec un outil, <code>scripts/migrate-recordings.ts</code>, hors du lecteur,
      et un fichier partagé sous une version ancienne continue de se jouer parce qu'un partage fige l'UFO@home qui le lit
      (voir <a href="/docs/share/">Partager</a>).</p>
    <p>Voici ce qu'a changé chaque version (c'est ce que cet outil sait convertir). La version 2 écrit
      <code>time</code> et <code>endTime</code> en texte EDTF plutôt qu'en champs d'une date (<code>{ "year": 1964, "month": 4, … }</code>),
      et <code>place</code> comme un lieu plutôt que comme une liste de positions portant chacune son nom, pour qu'un
      enregistrement et un événement de RR0 disent « quand » et « où » de la même façon. La version 3 dit de qui est chaque
      événement par un id (<code>who</code>, voir les événements dans <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.fr}</a>), et écrit un groupe de formes <code>{ id, members }</code>
      plutôt que la liste de ses membres ; les formes que listaient les <code>parts</code> d'un <code>blink</code> deviennent un
      groupe à elles. La version 4 appelle <code>snapshots</code> ce que la version 3 appelait <code>frozen</code>, puisque ce
      qu'il contient est une copie de ce que les sources ont répondu, pas l'original figé quelque part. La version 5 dit le véhicule où se trouvait le témoin comme un véhicule du décor, où le témoin est assis, là où la version 4 avait pour lui un champ <code>vehicle</code>, non dessiné : un seul véhicule, réglé à un seul endroit, le témoin dedans ou dehors.</p>
    <p>Chaque version a son schéma, à une adresse qui la nomme :
      <code>https://ufoathome.org/schema/5/sighting.schema.json</code> (et
      <code>case.schema.json</code>, <code>interview.schema.json</code> à côté).
      <code>/sighting.schema.json</code> est toujours la version courante. Un fichier peut nommer
      celle d'après laquelle il a été écrit dans <code>"$schema"</code>, dont se servent des
      éditeurs comme VS Code pour le vérifier pendant la frappe ; le lecteur ne le lit pas.</p>

    <h2 id="larger-ones-to-read">D'autres exemples, plus complets</h2>
    <p>Chaque démo de ce site est un simple fichier que vous pouvez ouvrir. Ces huit fichiers valent la
      lecture pour voir comment un vrai enregistrement est construit :</p>
    <div class="table-scroll">
    <table>
      <tr><th>Fichier</th><th>Ce qu'il faut y regarder</th></tr>
      <tr><td><a href="/demo-data/observer-chiles.json"><code>observer-chiles.json</code></a></td><td>Un vrai dossier : un témoin, l'un des deux enregistrements que liste <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>, huit images clés, un <code>weatherTrack</code> relevé avec son <code>weatherSource</code></td></tr>
      <tr><td><a href="/demo-data/sky-test-halos.json"><code>sky-test-halos.json</code></a></td><td>Aucun phénomène : un ciel réglé une fois (une seule image clé de <code>weatherTrack</code>, un voile de cirrostratus et l'alignement de ses cristaux), photographié par un <code>instrument</code> (un téléphone) dont l'<code>observerTrack</code> tourne, s'incline, roule et zoome, et déplace avec lui les reflets de l'objectif</td></tr>
      <tr><td><a href="/demo-data/sky-test-clouds.json"><code>sky-test-clouds.json</code></a></td><td>Trois couches nuageuses avec altitude, épaisseur, taille, densité et vent en mètres, évoluant sur la chronologie météo ; dans la première, une entrée <code>instances</code> : un nuage particulier de la couche, placé et dimensionné en mètres, qui grossit et s'assombrit sur les deux minutes</td></tr>
      <tr><td><a href="/demo-data/sky-test-aircraft.json"><code>sky-test-aircraft.json</code></a></td><td>Un <code>instrument</code>, un <code>exposureSeconds</code> et un <code>iso</code>, et un décor d'aéronef avec sa <code>track</code> et neuf <code>lights</code> à leurs cadences réelles, phares d'atterrissage compris</td></tr>
      <tr><td><a href="/demo-data/sky-test-reentry.json"><code>sky-test-reentry.json</code></a></td><td>Aucun phénomène : des <code>skyEvents</code> contenant une entrée <code>reentries</code> : le lanceur de Zond 4 se désagrégeant au-dessus du Kentucky en 1968 ; son chemin est déduit, son horaire, ses hauteurs et son éclat sont supposés, chaque valeur avec sa provenance</td></tr>
      <tr><td><a href="/demo-data/observer-csg2-falcon.json"><code>observer-csg2-falcon.json</code></a></td><td>Le compte rendu de Ron Lee (SeeSat-L), depuis Falcon (Colorado), du deuxième étage qui a lancé CSG-2 (Falcon 9, 31 janvier 2022), freinant pour quitter son orbite et vidangeant ses réservoirs tout en tournant sur lui-même : des <code>skyEvents</code> contenant une entrée <code>launches</code> munie de <code>jets</code> ; l'orbite est tirée des éléments Space-Track de CSG-2, le freinage, les vidanges et la rotation sont supposés, avec leur provenance. C'est l'une des trois vues de <a href="/demo-data/case-csg2.json"><code>case-csg2.json</code></a> : les deux autres montrent sa montée vue de Nassau et sa fin vue d'Oklahoma City, avec des témoins supposés</td></tr>
      <tr><td><a href="/demo-data/sky-test-laser-meudon.json"><code>sky-test-laser-meudon.json</code></a></td><td>Aucun phénomène : des <code>skyEvents</code> contenant une entrée <code>beams</code> : le laser vert de 10 W que l'Observatoire de Paris a tiré de sa coupole de Meudon vers sa coupole de Paris le 9 octobre 2026, vu du parc de Meudon ; la hauteur de l'émetteur et l'ouverture du faisceau sont supposées, avec leur provenance, et la lumière est calculée</td></tr>
      <tr><td><a href="/demo-data/instrument-instamatic.json"><code>instrument-instamatic.json</code></a></td><td>La même observation que <code>observer-socorro.json</code>, à un champ près. Comparez les deux</td></tr>
    </table>
    </div>

    <h2>Quatre règles qui décident du sens d'un fichier</h2>
    <ul class="plain">
      <li><strong>Les champs discrets sont maintenus, les continus sont interpolés.</strong> Une forme
        absente d'un keyframe ultérieur reste dans son état, et de même tout champ qu'un keyframe
        omet dans une forme qu'il énonce : un keyframe qui ne donne qu'un nouvel <code>aim</code>
        déplace la forme et garde tout le reste (énoncer <code>bounds</code> sans <code>aim</code> ni
        <code>angular</code> est lu comme la déplacer par ses pixels) ; une forme dont le premier keyframe est
        à cinq secondes est déjà dessinée, dans cet état, dès l'instant zéro. Pour qu'une chose cesse d'être
        visible, posez-lui un keyframe à <code>transparency: 1</code> ; ou, sans toucher à ses keyframes,
        dites-le par un événement : <code>{ eventType: "vanish", who: sourceId, t }</code>, et <code>appear</code> pour
        ce qui revient ou n'est pas encore là, d'un coup à <code>t</code>, ou progressivement jusqu'à <code>until</code>.</li>
      <li><strong>Des angles, rien d'autre.</strong> Aucune taille ni distance réelle n'est stockée
        où que ce soit. Les mètres sont déduits, en inégalités, de ce que le phénomène a été déclaré
        passer derrière ou devant (<code>decor[].occludesSourceIds</code>).</li>
      <li><strong>L'énoncé l'emporte sur le déduit.</strong> <code>occludesSourceIds</code> contient des affirmations du témoin. Rien dans ce format
        <em>ne peut</em> les déduire : il décrit une apparence dans un champ de vision, pas une
        position dans l'espace.</li>
      <li><strong>Absent n'est pas zéro.</strong> Pas de piste sonore signifie que personne n'a posé
        la question ; <code>kind: "none"</code> signifie que le témoin a déclaré n'avoir rien
        entendu. La même distinction vaut pour la météo et les nuages de glace.</li>
    </ul>
    <p class="small">Cette page est la référence du format. Le raisonnement derrière chaque champ est
      dans les commentaires de documentation de son type, que les extraits ci-dessus proposent à la
      complétion, et dans le <a href="https://github.com/RR0/UfoAtHome">code source</a>.</p>
  </div>
</section>
`
  }

  private es(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
        <p>En UFO@home hay dos tipos de observación: la que relata el testigo, y las que teorizan los investigadores, las <a data-concept="reading" href="/docs/format/readings/">lecturas</a>. Ambas desembocan en simulaciones, que las confrontan con lo real, es decir con las circunstancias conocidas, simuladas también.</p>
    <div class="uses">
${this.useCases.grid(this.useCases.observationCards("es"))}
    </div>

    <h2>El archivo de observación (avanzado)</h2>
    <p>Represente un testimonio o una lectura (una interpretación) de él, una observación tiene propiedades propias que permiten representarla. Esas propiedades pueden exportarse a un archivo de texto (JSON) en tu equipo, o publicarse en un servidor de tu elección donde un reproductor o editor de UFO@home podrá leerlas.</p>

    <h3 id="a-whole-file">Ejemplo</h3>
    <p>La grabación más pequeña que aún expresa algo — un óvalo silencioso que cruza el cielo en
      doce segundos, en una fecha real y en un lugar real. Todo lo demás del formato es opcional, y
      todo lo que sigue cumple una función:</p>
    <pre data-json=""><code>${this.escape(this.example)}</code></pre>
    <p class="small">Para modificarlo y verlo reproducirse, pégalo en <a href="/edit/">el editor</a>,
      que completa cada clave que tiene el formato, ofrece las palabras que acepta cada una, y
      dice lo que el modelo dice de ella.</p>
    <p>Es <a href="/demo-data/example-minimal.json"><code>/demo-data/example-minimal.json</code></a>
      en este sitio, así que puedes descargarlo, y
      <a href="/play/?file=https://ufoathome.org/demo-data/example-minimal.json">reproducirlo</a> antes de cambiar
      nada. Observa que aparecen tanto <code>angular</code> como <code>bounds</code>: el ángulo es lo que
      el archivo SIGNIFICA, y los píxeles se vuelven a derivar de él al cargar — escribe el ángulo, y deja
      que se te corrija una estimación errónea de los píxeles.</p>

    <h3>Calificación de los valores</h3>
    <p>Todo valor de una grabación puede escribirse desnudo, lo que significa que lo dijo el testigo, o envuelto con su procedencia:</p>
    <pre data-json=""><code>{
  "durationSeconds": {
    "value": 15,
    "basis": "derived",
    "rationale": "13 a 18 s en la síntesis del investigador; se tomó el punto medio"
  }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>value</code></td><td>El propio valor, tal como se escribiría desnudo</td></tr>
      <tr><td><a href="#basis"><code>basis</code></a></td><td>Qué tipo de valor es</td></tr>
      <tr><td><code>rationale</code></td><td>Por qué, o cómo se obtuvo: una cadena, o una por idioma (<code>{ "fr": "…", "en": "…" }</code>), pues un informe sobre el caso se lee en el idioma de su lector</td></tr>
      <tr><td><a href="#source"><code>source</code></a></td><td>En qué se basa, lo que alguien iría a consultar</td></tr>
      <tr><td><a href="#how"><code>how</code></a></td><td>Cómo lo obtuvo el testigo, lo que decide cuánto puede desviarse</td></tr>
      <tr><td><code>range</code></td><td>Hasta dónde lo deja ir lo que se sabe: el menor y el mayor de un número (<code>[50, 52]</code>), <code>null</code> del lado que nada acota (<code>[350, null]</code>), o el intervalo EDTF de una fecha (<code>"1976-06/1976-07"</code>). Una lectura puede mover el valor dentro de él, y contradice lo que se sabe más allá. Sin él, un valor dicho o deducido es lo que se sabe, y uno supuesto es libre</td></tr>
    </table>
    </div>
    <h4 id="basis"><code>basis</code>: el tipo de valor</h4>
    <p>Los valores de <code>basis</code>, del más independiente del relato al más libre:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Valor</th><th>Significado</th></tr>
      <tr><td><code>established</code></td><td>Fijado fuera de la observación y de la reconstrucción: un documento, un registro, un levantamiento, una medida hecha por otros fuera del suceso (un radar, una órbita publicada); <code>rationale</code> lo nombra</td></tr>
      <tr><td><code>measured</code></td><td>Leído en un instrumento durante la observación, por el testigo o el investigador: un reloj, una brújula, un calibre, una foto</td></tr>
      <tr><td><code>stated</code></td><td>Dicho por el testigo: lo que significa un valor desnudo</td></tr>
      <tr><td><code>derived</code></td><td>Deducido de lo dicho y de algo comprobable (la anchura de una carretera, un mapa, un dibujo acotado); <code>rationale</code> da el cálculo</td></tr>
      <tr><td><code>assumed</code></td><td>Elegido para que la reconstrucción tenga un valor, donde nada lo fija: <code>rationale</code> dice por qué, <code>source</code> de dónde se sacó la suposición. La lista de lo que hay que volver a preguntar al testigo o al expediente</td></tr>
      <tr><td><code>fitted</code></td><td>Movido, dentro de lo que se sabe, para ver si una hipótesis puede encajar (<code>rationale</code> dice cuál). Nada se confronta nunca con él: moverlo no es una contradicción, y coincidir con él no es un hallazgo</td></tr>
    </table>
    </div>
    <p>Una lectura se juzga contra todo valor que no sea <code>assumed</code> ni <code>fitted</code>: si tiene que cambiarlo más allá de su <code>range</code>, es una contradicción. Un valor <code>assumed</code> o <code>fitted</code>, en cambio, puede moverse libremente.</p>
    <p>El orden de esta tabla dice hasta qué punto un valor es independiente del relato, no hasta qué punto es preciso: un registro puede ser vago, una hora leída en el reloj de pulsera exacta. Su precisión se dice con <code>range</code>.</p>
    <p>Un valor <code>measured</code> o <code>established</code> no debe nada a la memoria del testigo: se le aplica el error de su lectura, no una ley de percepción. Cuando su <code>range</code> da sus dos límites, es lo que vale el instrumento, y es lo que cuenta. Si no, aquello a lo que se lee el instrumento que nombra su <code>how</code>, según las fuentes (ninguna medida en testigos; una graduación leída a su marca más pequeña lo es a media marca, JCGM 100:2008, la GUM):</p>
    <ul>
      <li>una hora leída en un reloj (<code>clock</code>), al minuto: a medio minuto. El desfase del propio reloj no está incluido, a falta de una cifra que lo diga: va en el <code>range</code>;</li>
      <li>una altura: un clinómetro (<code>clinometer</code>) al cuarto de grado (especificación del Suunto PM-5), un teléfono (<code>phone</code>) a 1,7° (Lee 2013);</li>
      <li>un rumbo: una brújula (<code>compass</code>) graduada cada 2° a 1°, un teléfono a 12° sin calibrar (IPIN 2013; 2,6° al aire libre una vez calibrado, Lee 2013). Una declinación magnética ignorada se suma;</li>
      <li>un <code>instrument</code> sin nombrar: el más amplio de su tipo, pues no saber cuál era es no saber más que del peor;</li>
      <li>un tamaño angular medido en una imagen: un elemento de lo que resuelve el instrumento en ese campo, y solo una cota por debajo. Sin resolución conocida (a simple vista, o en una imagen sin encuadre), una quinta parte: una convención, que ninguna fuente cifra.</li>
    </ul>
    <h4 id="source"><code>source</code>: en qué se basa</h4>
    <p>Los tipos de <code>source</code>, uno solo cada vez (ninguno para un valor <code>fitted</code>, ajustado por el autor de una lectura para poner a prueba una hipótesis, que es de donde viene; para un valor <code>assumed</code>, aquello de lo que se sacó la suposición):</p>
    <div class="table-scroll">
    <table>
      <tr><th>Tipo</th><th>Campos</th></tr>
      <tr><td><code>said</code></td><td><code>{ interview, segment, range }</code>: el pasaje de una entrevista del caso, siendo <code>interview</code> el <code>id</code> de ese suceso y <code>segment</code> el turno de palabra. Un valor que el testigo corrigió cita la entrevista más reciente, los demás la primera: lo que cambió se lee en lo que cita cada valor</td></tr>
      <tr><td><code>document</code></td><td><code>at</code> (una página, el número de una pregunta) y <code>url</code></td></tr>
      <tr><td><code>picture</code></td><td>El <code>id</code> de la imagen de la grabación en la que se midió</td></tr>
      <tr><td><code>tool</code></td><td>Lo que lo midió o calculó: IPACO, QGIS, un teodolito</td></tr>
    </table>
    <p>Un <code>basis</code> no casa con cualquier <code>source</code>: un valor <code>established</code> nunca se basa en <code>said</code>, ya que lo que dijo el testigo es el relato mismo. Es <code>stated</code>, o <code>derived</code> cuando se saca de ello. Un valor <code>fitted</code> tampoco nombra ninguna fuente. El editor propone <code>stated</code> cuando se elige un pasaje para uno u otro, y el validador señala ambos pares.</p>
    </div>
    <h4 id="how"><code>how</code>: cómo lo obtuvo el testigo</h4>
    <p>Los valores de <code>how</code>, según el tipo de valor:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Tipo de valor</th><th>Valores</th></tr>
      <tr><td>Hora o duración</td><td><code>clock</code>, <code>anchored</code> (a un suceso), <code>estimated</code></td></tr>
      <tr><td>Tamaño</td><td><code>shown-on-the-spot</code>, <code>arm-length-gauge</code>, <code>recalled-object</code> («como la Luna llena»: comparado con algo conocido, no estimado con el brazo extendido, lo que un testigo sobrestima de tres a cuatro veces)</td></tr>
      <tr><td>Altura</td><td><code>clinometer</code>, <code>phone</code>, <code>instrument</code> (sin nombrar), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Rumbo</td><td><code>compass</code>, <code>phone</code>, <code>instrument</code> (sin nombrar), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Distancia</td><td><code>occlusion</code>, <code>known-size</code>, <code>triangulation</code>, <code>estimated</code></td></tr>
    </table>
    </div>
    <p>En el editor, todo esto se escribe en la ventana de la pastilla de base del valor. Los pasajes ofrecidos son las entrevistas del caso, las imágenes las de la grabación. Los objetos seguidos en un vídeo (Fotos, <em>Objetos del vídeo</em>) se escriben con su primera dirección y su tamaño <code>measured</code>, con el vídeo nombrado en la justificación.</p>

    <h3>Secciones</h3>
    <p>Las secciones del archivo se describen a continuación una a una, en el orden de las pestañas del editor. Cada una lleva por título la propiedad del archivo (o las propiedades) que contiene lo esencial de ella, y reúne los campos de un mismo tema; en el archivo, todos esos campos están al mismo nivel.</p>

    <h4 id="summary"><code>description</code>: el resumen</h4>
    <p>Lo que identifica la observación y la presenta: su identificador, su relato en prosa, lo que la representa allí donde solo se cita, sus etiquetas y sus fuentes.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>version</code></td><td>La versión del formato: <code>4</code> (ver Versiones del formato)</td></tr>
      <tr><td><code>id</code></td><td>Qué relato es este, único entre todas las grabaciones de cualquier parte: el día, y luego quién lo vio (<code>"1964-04-24-ZamoraLonnie"</code>), o dónde para un testigo anónimo (<code>"1964-04-24-Socorro"</code>). Aquello por lo que un caso lo nombra no es este id sino el de su evento (véase más abajo).</td></tr>
      <tr><td><code>description</code></td><td>El relato en prosa — una cadena, o una por idioma (véase más abajo)</td></tr>
      <tr><td><code>image</code>, <code>summary</code>, <code>summaryTime</code></td><td>Lo que representa la observación donde solo se enlaza y nunca se reproduce: la tarjeta que muestra un enlace compartido (véase <a href="/docs/share/">Compartir</a>). <code>image</code> es una imagen, una dirección (absoluta, relativa al archivo, o una ruta RR0 desde la raíz del sitio); <code>summary</code> una o dos frases, una cadena o una por idioma. Ausentes, la tarjeta muestra el logotipo y dice quién la vio, en qué caso y cuándo, hasta donde lo diga el archivo. <code>summaryTime</code> es el segundo de la grabación en que se fotografía la imagen de la tarjeta (0 por defecto: la primera imagen), para una grabación cuya primera imagen no muestra el fenómeno; solo la herramienta de captura del proyecto lo lee, nunca el reproductor</td></tr>
      <tr><td><code>tags</code></td><td>Una lista de cadenas, escritas en inglés: son términos técnicos, y dos grabaciones que comparten uno tienen que coincidir en él. A cada lector se le muestran en su propio idioma cuando se conoce una traducción, que hoy es el caso de ${this.tags()}. La lista no está cerrada: cualquier otra se muestra tal como está escrita, y los códigos de clasificación (<code>"RR3"</code>, <code>"NL"</code>) o las referencias de caso (<code>"Blue Book 8729"</code>) se escriben tal cual. Una cambia la reproducción: <code>paralysis</code> mantiene inmóvil la vista del testigo</td></tr>
      <tr><td><code>sources</code></td><td>Dónde leer el relato tal como se dio, con la forma de una <a href="https://www.npmjs.com/package/@rr0/data">fuente RR0</a>: <code>[{ type, title, authors, url, publication: { publisher, time }, index }]</code>, siendo <code>type</code> <code>book</code> o <code>article</code>, o nada para una página web o una publicación, que entonces es solo su <code>url</code>. Se muestran en el panel <q>?</q> del reproductor, enlazadas cuando tienen dirección; se copian tal cual en un expediente RR0</td></tr>
    </table>
    </div>

    <h4 id="witness"><code>observer</code>: el testigo</h4>
    <p>Quién lo vio, y cómo se recogió su relato: ver también <a data-concept="witness" href="/docs/witness/">El testigo</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>observer</code></td><td><code>{ id, title, lastName, firstNames }</code>, todos opcionales; se omite por completo para un testigo anónimo. <code>id</code> es una referencia a la persona (en RR0, su directorio: <code>"ZamoraLonnie"</code>); los demás campos la describen cuando aún no tiene <code>id</code></td></tr>
      <tr><td><code>account</code></td><td>Quién lo vio y cómo viajó el relato: <code>observerAgeYears</code> (en aquel momento), <code>observerBirth</code> (fecha de nacimiento, mantenida en fase con él), <code>observerPerception</code> (visión del color, alcohol, fatiga: solo lo que difiere de un testigo típico), <code>observerOccupation</code>, <code>source</code> (cómo llegó a quien escribió la grabación: <code>on-site</code>, <code>interview</code>, <code>telephone</code>, <code>questionnaire</code>, <code>letter</code>, <code>social-media</code>, <code>press</code>) y <code>followedUp</code> (si se volvió a contactar al testigo después), y para los métodos de evaluación (véase <a href="https://rr0.org/science/crypto/ufo/enquete/methode/Ballester-Guasp.html">Ballester-Guasp</a>): <code>observerOccupationKind</code> (<code>student</code>, <code>worker</code>, <code>farmer</code>, <code>homemaker</code>, <code>merchant</code>, <code>business</code>, <code>employee</code>, <code>artist</code>, <code>technician</code>, <code>police</code>, <code>pilot</code>, <code>military</code>), <code>observerGraduate</code>, <code>enquiryMinutes</code> (tiempo que el encuestador pasó con el testigo), <code>observersRelation</code> (<code>friends</code>, <code>family</code>, <code>professional</code>, <code>none</code>), <code>activity</code> (<code>leisure</code>, <code>travelling</code>, <code>cultural</code>, <code>working</code>) y <code>strangeness</code> (cada uno de los siete factores juzgados por los encuestadores, verdadero o falso: <code>appearance</code>, <code>movement</code>, <code>incongruity</code>, <code>detection</code>, <code>close</code>, <code>beings</code>, <code>traces</code>), y <code>physicalTraces</code> (las huellas señaladas en el lugar, explicadas o no desde entonces: cada una un <code>id</code>, un <code>kind</code> (<code>burn</code>, <code>imprint</code>, <code>vegetation</code>, <code>soil</code>, <code>residue</code>, <code>other</code>) y un <code>title</code>)</td></tr>
    </table>
    </div>

    <h4 id="location"><code>place</code>: el lugar</h4>
    <p>Dónde ocurrió, y las carreteras que el mapa no tiene.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>place</code></td><td>Dónde ocurrió, como los eventos de RR0 escriben un lugar (el <code>PlaceJson</code> de <a href="https://www.npmjs.com/package/@rr0/place"><code>@rr0/place</code></a>): <code>{ said, name, locations: [{ lat, lng }] }</code>, siendo <code>said</code> el lugar donde el testigo dice que estaba, con sus palabras (<code>"cerca de Grenoble, rue des Alliés"</code>), y <code>name</code> el nombre completo del lugar a partir del cual se resolvieron las coordenadas. Una búsqueda nunca sustituye <code>said</code>: unas coordenadas encontradas por un geocodificador son <code>derived</code>, con el geocodificador como <code>source</code> y, para un lugar que es una extensión (una ciudad), esa extensión como <code>range</code>; el testigo situado en el centro de un lugar así está allí por suposición (<code>assumed</code>)</td></tr>
      <tr><td><code>roads</code></td><td>Las carreteras o caminos que dibuja el propio plano del relato, cuando el mapa no los tiene: <code>[{ id, title, surface, widthM, path, source }]</code>, siendo <code>surface</code> <code>paved</code>, <code>gravel</code> o <code>dirt</code>, <code>path</code> el eje como <code>[{ eastM, northM }]</code> desde el lugar del testigo al inicio, y <code>source</code> el plano o levantamiento del que se tomó. Se leen como objetos del <code>decor</code> del tipo <code>road</code>, con los mismos campos (<code>sizeM.widthM</code> para el ancho), y se reescriben así; una carretera del decorado también puede llevar su tráfico (véanse los campos de contexto)</td></tr>
    </table>
    </div>

    <h4 id="date"><code>time</code>: la fecha</h4>
    <p>Cuándo ocurrió y cuánto duró.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>time</code>, <code>endTime</code></td><td>La fecha escrita en <a href="https://www.loc.gov/standards/datetime/">EDTF</a>, en la hora legal de <code>utcOffsetHours</code>, como la escriben los eventos de RR0: <code>"1964-04-24T17:50"</code>, <code>"1954"</code>, <code>"1948-07-24T02:45~"</code> (aproximada), <code>"2025-06?"</code> (incierta), <code>"1965-07-01%"</code> (ambas), <code>"19XX"</code> (un año enmascarado), <code>"2022-21"</code> (la primavera de 2022), o <code>"05:00"</code> solo para una hora recordada sin su fecha. Cada parte es opcional empezando por la derecha: así expresa el formato “1954” o “hacia las 05:00”. Es un subconjunto de EDTF (nivel 0, estos calificativos sobre la fecha entera, años enmascarados, estaciones); <a href="https://www.npmjs.com/package/@rr0/time"><code>@rr0/time</code></a> es el modelo EDTF completo de RR0, al que las herramientas de UFO@home convierten las fechas de una grabación</td></tr>
      <tr><td><code>durationSeconds</code></td><td>Una alternativa a <code>endTime</code>, y prevalece si se dan las dos</td></tr>
      <tr><td><code>durationText</code></td><td>La duración tal como se enunció cuando no era exacta: una duración ISO 8601 con una duda (<code>PT10M~</code>) o un rango (<code>PT5M/PT10M</code>). <code>durationSeconds</code> es entonces la única duración a la que se reproduce, elegida a partir de ella</td></tr>
      <tr><td><code>utcOffsetHours</code></td><td>La hora LEGAL que marcaba el reloj del testigo (+1 para Francia en 1965). Si falta, se aproxima a partir de la longitud, que no puede conocer la hora legal ni un cambio de horario de verano</td></tr>
      <tr><td><code>timeZone</code></td><td>La zona IANA de la que se derivó el desfase (<code>"Europe/Paris"</code>): la regla, mientras que <code>utcOffsetHours</code> es el número que daba en esa fecha. Solo se lee el número para situar el cielo; la zona es lo que permite derivar de nuevo el desfase cuando cambia la fecha</td></tr>
    </table>
    </div>

    <h4 id="environment"><code>decor</code>: el entorno</h4>
    <p>Los desplazamientos del testigo y lo que hizo, el instrumento, el decorado y los vehículos: ver <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.es}</a>.</p>

    <h4 id="sky"><code>skyEvents</code>, <code>weatherTrack</code>: el cielo</h4>
    <p>Lo que ocurrió en el cielo, y el tiempo con sus nubes: ver <a href="/docs/format/context/#events-of-the-sky">los sucesos del cielo</a> y <a href="/docs/format/context/#the-weather-and-its-clouds">el tiempo</a>.</p>

    <h4 id="phenomenon"><code>timeline</code>: el fenómeno</h4>
    <p>Las formas del fenómeno, dónde estaban y de qué tamaño, las dice instante a instante la <a href="/docs/format/timeline/">línea de tiempo</a>. Lo que pudo ser el fenómeno es una <a data-concept="reading" href="/docs/format/readings/">lectura</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>timeline</code></td><td>Lo que se vio, instante a instante: una de las propiedades más importantes de una observación, descrita en <a href="/docs/format/timeline/">su propia página</a></td></tr>
      <tr><td><code>milestones</code></td><td>Los momentos con nombre del relato, mostrados en la barra de reproducción: <code>[{ t, label, note }]</code>, siendo <code>label</code> la letra o el número que usa el propio relato (<code>"A"</code>, <code>"B"</code>) o un par de palabras, y <code>note</code> lo que ocurrió entonces, con las palabras del relato cuando sea posible (una cadena, o una por idioma)</td></tr>
    </table>
    </div>

    <h4 id="sound"><code>soundTrack</code>: el sonido</h4>
    <p>La pista sonora: ver <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.es}</a>.</p>

    <h4 id="pictures"><code>references</code>: las fotos</h4>
    <p>Las fotos del lugar puestas sobre la escena (<code>references</code>): ver <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.es}</a>.</p>

    <h2>Varios testigos: el caso</h2>
    <p>Cada testigo tiene su propia grabación, y una grabación no dice a qué caso
      pertenece: un relato se sostiene por sí solo. Lo que los muestra juntos es el
      <strong>caso</strong>, que los nombra: el
      <code>case.json</code> de un expediente de <a href="https://rr0.org">RR0</a>, que indica el
      título, la fecha y la clasificación del caso, y enumera todo lo que ocurrió en él como
      <code>events</code>. Sus eventos de tipo <code>sighting</code> son sus relatos, cada uno apuntando
      a la grabación de un testigo:</p>
    <pre data-schema="case"><code>{
  "id": "ChilesWhitted",
  "title": "Chiles et Whitted",
  "time": "1948-07-24 02:45",
  "events": [
    { "type": "event", "eventType": "sighting", "url": "observer-chiles.json" },
    { "type": "event", "eventType": "sighting", "url": "observer-whitted.json" }
  ]
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>id</code></td><td>El identificador propio del caso. En rr0.org es el directorio del expediente y puede omitirse; un archivo de caso independiente lo indica</td></tr>
      <tr><td><code>title</code>, <code>time</code></td><td>El nombre del caso, y cuándo ocurrió tal como RR0 escribe una hora (<code>"1948-07-24 02:45"</code>, <code>"1954"</code>). El reproductor nombra un caso que abre por su título</td></tr>
      <tr><td><code>events</code></td><td>La cronología del caso. Solo se reproducen los <code>sighting</code>, cada uno por su <code>url</code>, leída respecto a la dirección del propio archivo de caso (de modo que el mismo caso funciona desde la página de su expediente y desde cualquier otro lugar); los marcados con <code>interpretationOf</code> son lecturas de uno de ellos (véase <a href="/docs/format/readings/#another-reading-an-interpretation-is-another-sighting">${DocsFormatReadingsPage.TITLE.es}</a>); los demás (un artículo, una película, una confesión) son los eventos ordinarios de RR0. Un evento lleva un <code>id</code> cuando una lectura lo designa, y solo entonces: pertenece al caso, así que debe ser único entre los eventos del caso y en ninguna otra parte, y una referencia se lee en el archivo que la escribe. Un <code>interpretationOf</code> que ningún evento lleva se lee, como antes, como el <code>id</code> que declara una grabación que el caso enumera; el que no corresponde a ninguno de los dos es un fallo del caso, que el reproductor señala en su consola, el editor sobre sus grabaciones, y el <code>validate.py</code> del skill cuando se le da el archivo del caso.</td></tr>
      <tr><td><code>image</code>, <code>summary</code></td><td>Lo que muestra un enlace compartido al caso, como para una grabación (véase <a href="/docs/share/">Compartir</a>): una imagen, y una o dos frases, una cadena o una por idioma</td></tr>
    </table>
    </div>
    <p>Dáselo a <code>&lt;rr0-sighting src&gt;</code> o al reproductor, y cada testigo podrá
      elegirse de una lista. Una grabación puede darse directamente, sin caso, pero un caso con un solo
      avistamiento funciona igual y nombra lo que muestra. Pruébalo con
      <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>
      (<a href="/play/?file=https://ufoathome.org/demo-data/case-chiles-whitted.json">reproducirlo</a>).</p>

    <h2>Decirlo en más de un idioma</h2>
    <p>Una grabación pasa de un lector a otro, así que cada campo que escribe un autor puede contener
      una cadena por idioma en lugar de una sola: <code>description</code>, el <code>title</code> de
      una forma o de un elemento del decorado, y el <code>label</code> y la <code>note</code> de un hito.</p>
    <pre data-json=""><code>{
  "description": {
    "fr": "Tout le compte rendu de Lonnie Zamora, d'un seul tenant…",
    "en": "Lonnie Zamora's whole account, of a piece…"
  }
}</code></pre>
    <p>Las claves son etiquetas de idioma tal como las da un navegador (<code>fr</code>, <code>en</code>,
      <code>pt-BR</code>), y ninguna es obligatoria. Una cadena simple sigue siendo perfectamente válida y
      significa “en el idioma en que se escribiera” — lo que es toda grabación hecha antes de esto.
      Un lector cuyos idiomas no son ninguno de los presentes recibe lo que el archivo SÍ tiene en
      lugar de un campo vacío: una traducción que falta nunca debe convertir algo que el testigo
      dijo en algo que no dijo.</p>
    <p>El idioma que recibe un lector es el de su navegador, salvo que la página diga otra cosa: un
      <code>lang</code> en el propio elemento, o en cualquier cosa a su alrededor, se toma primero — un
      artículo que declara su propio idioma ya ha dicho en qué idioma lo está leyendo su lector. La
      lista del navegador viene después, así que declarar uno fuerza una elección sin descartar los
      demás.</p>
    <p>El editor muestra un idioma, el del lector, y al escribir solo toca ese —
      así que abrir un archivo en el otro idioma y escribir es como se añade una traducción, y un
      autor no puede borrar la de otro.</p>

        ${this.further("es")}

    <h2>Comprobar un archivo</h2>
    <p>El formato se publica también como <a href="${new URL(FormatVersion.schemaUrl("sighting")).pathname}">JSON Schema</a>,
      generado a partir de los mismos tipos que el reproductor: todas las claves que conoce, lo que puede
      contener cada una, y las palabras que acepta una lista cerrada. Una clave mal escrita o un valor
      desconocido no lo superan. No dice nada de lo que puede omitirse, que es una cuestión de sentido que
      responde esta página. Para ver el resultado, abre el archivo en <a href="/play/">el reproductor</a>,
      desde un enlace, o desde tu disco con las imágenes y los modelos que nombra. El reproductor
      lo comprueba del mismo modo al cargar, e indica tras un ⚠ sobre la imagen lo que no pudo reproducir
      tal como está escrito: una clave que nada lee, una palabra fuera de su lista, y lo que tuvo que
      inventar porque el primer fotograma clave de una forma lo omitía (un campo mantenido desde el
      fotograma clave anterior es la <a href="#four-rules-that-decide-what-a-file-means">primera de las cuatro reglas</a> de más abajo, no un problema).</p>

    <h3>Versiones del formato</h3>
    <p>Un archivo indica la versión de su formato en <code>version</code>: <code>4</code> desde noviembre de 2026. Es la versión del FORMATO, no la de UFO@home: añadir un campo no la
      cambia, ya que un reproductor ignora lo que no conoce. Solo cambia el día en que un campo cambia de sentido o de forma.</p>
    <p>Un reproductor lee UNA sola versión y rechaza cualquier otra, más reciente o más antigua, con un mensaje que lo dice,
      en lugar de reproducir algo distinto de lo que el archivo dice. Las versiones antiguas no se convierten al leer: un
      archivo escrito en una de ellas se actualiza con una herramienta, <code>scripts/migrate-recordings.ts</code>, fuera del
      reproductor, y un archivo compartido bajo una versión antigua sigue reproduciéndose porque al compartir se fija el
      UFO@home que lo lee (ver <a href="/docs/share/">Compartir</a>).</p>
    <p>Lo que cambió cada versión, que es lo que esa herramienta conoce. La versión 2 escribe <code>time</code> y
      <code>endTime</code> como texto EDTF en lugar de los campos de una fecha (<code>{ "year": 1964, "month": 4, … }</code>), y
      <code>place</code> como un lugar en vez de una lista de ubicaciones con su propio nombre cada una, para que una grabación y
      un evento de RR0 digan «cuándo» y «dónde» del mismo modo. La versión 3 dice de quién es cada evento mediante un id
      (<code>who</code>, ver los eventos en <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.es}</a>), y escribe un grupo de formas como <code>{ id, members }</code> en lugar de la
      lista de sus miembros; las formas que un <code>blink</code> listaba en sus <code>parts</code> pasan a ser un grupo propio.
      La versión 4 llama <code>snapshots</code> a lo que la versión 3 llamaba <code>frozen</code>, ya que lo que contiene es una
      copia de lo que respondieron las fuentes, no el original congelado en alguna parte. La versión 5 dice el vehículo en que iba el testigo como un vehículo del decorado, en que va sentado el testigo, donde la versión 4 tenía para él un campo <code>vehicle</code>, no dibujado: un solo vehículo, ajustado en un solo sitio, el testigo dentro o fuera.</p>
    <p>Cada versión tiene su esquema, en una dirección que la nombra:
      <code>https://ufoathome.org/schema/5/sighting.schema.json</code> (y
      <code>case.schema.json</code>, <code>interview.schema.json</code> al lado).
      <code>/sighting.schema.json</code> es siempre la versión actual. Un archivo puede nombrar aquella
      con la que se escribió en <code>"$schema"</code>, que editores como VS Code usan para comprobarlo
      mientras se escribe; el reproductor no lo lee.</p>

    <h2 id="larger-ones-to-read">Otros ejemplos, más completos</h2>
    <p>Cada demo de este sitio es un simple archivo que puedes abrir. Estos ocho son los que vale la
      pena leer para ver cómo se construye una grabación real:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Archivo</th><th>Qué mirar en él</th></tr>
      <tr><td><a href="/demo-data/observer-chiles.json"><code>observer-chiles.json</code></a></td><td>Un caso real: un testigo, una de las dos grabaciones que enumera <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>, ocho fotogramas clave, un <code>weatherTrack</code> consultado con su <code>weatherSource</code></td></tr>
      <tr><td><a href="/demo-data/sky-test-halos.json"><code>sky-test-halos.json</code></a></td><td>Ningún fenómeno: un cielo preparado una vez (un solo fotograma clave de <code>weatherTrack</code>, un velo de cirrostratos y la alineación de sus cristales), fotografiado con un <code>instrument</code>, un teléfono, cuyo <code>observerTrack</code> gira, se inclina, rueda y hace zoom, y desplaza con él los reflejos del objetivo</td></tr>
      <tr><td><a href="/demo-data/sky-test-clouds.json"><code>sky-test-clouds.json</code></a></td><td>Tres capas de nubes con altitud, espesor, tamaño, densidad y viento en metros, evolucionando en la línea de tiempo meteorológica — y en la primera una entrada <code>instances</code>: una nube del campo, situada y dimensionada en metros, que crece y se oscurece a lo largo de los dos minutos</td></tr>
      <tr><td><a href="/demo-data/sky-test-aircraft.json"><code>sky-test-aircraft.json</code></a></td><td>Un <code>instrument</code>, un <code>exposureSeconds</code> y un <code>iso</code>, y una aeronave de <code>decor</code> con una <code>track</code> y nueve <code>lights</code> a sus cadencias de destello reales, luces de aterrizaje incluidas</td></tr>
      <tr><td><a href="/demo-data/sky-test-reentry.json"><code>sky-test-reentry.json</code></a></td><td>Ningún fenómeno: <code>skyEvents</code> con una <code>reentries</code>, el lanzador de Zond 4 desintegrándose sobre Kentucky en 1968, su camino derivado y su horario, alturas y brillo supuestos, cada valor con su procedencia</td></tr>
      <tr><td><a href="/demo-data/observer-csg2-falcon.json"><code>observer-csg2-falcon.json</code></a></td><td>El relato de Ron Lee (SeeSat-L) de la segunda etapa que lanzó CSG-2 (Falcon 9, 31 de enero de 2022), vista desde Falcon (Colorado) frenando para salir de su órbita y purgando sus depósitos mientras giraba: <code>skyEvents</code> con una <code>launches</code> con <code>jets</code>, la órbita sacada de los elementos Space-Track de CSG-2, el frenado, las purgas y el giro supuestos con su procedencia; una de las tres vistas de <a href="/demo-data/case-csg2.json"><code>case-csg2.json</code></a>, las otras su ascenso visto desde Nassau y su final visto desde Oklahoma City, testigos supuestos</td></tr>
      <tr><td><a href="/demo-data/sky-test-laser-meudon.json"><code>sky-test-laser-meudon.json</code></a></td><td>Ningún fenómeno: <code>skyEvents</code> con un <code>beams</code>, el láser verde de 10 W que el Observatorio de París disparó desde su cúpula de Meudon a su cúpula de París el 9 de octubre de 2026, visto desde el parque de Meudon, la altura del emisor y la apertura supuestas con su procedencia, la luz calculada</td></tr>
      <tr><td><a href="/demo-data/instrument-instamatic.json"><code>instrument-instamatic.json</code></a></td><td>El mismo avistamiento que <code>observer-socorro.json</code>, cambiado en un solo campo. Compara los dos</td></tr>
    </table>
    </div>

    <h2>Cuatro reglas que deciden lo que significa un archivo</h2>
    <ul class="plain">
      <li><strong>Los campos discretos se mantienen, los continuos se interpolan.</strong> Una forma omitida en
        un fotograma clave posterior se queda como estaba, y lo mismo cualquier campo que un fotograma clave omita en una forma
        que sí vuelve a indicar: un fotograma clave que solo da un nuevo <code>aim</code> mueve la forma y conserva
        todo lo demás (volver a indicar <code>bounds</code> sin <code>aim</code> ni
        <code>angular</code> se entiende como moverla por sus píxeles); una cuyo primer fotograma clave está a los cinco segundos ya está
        pintada, en ese estado, desde cero. Para que algo deje de ser visible, ponle un fotograma clave con
        <code>transparency: 1</code>; o, sin tocar sus
        fotogramas clave, dilo con un evento: <code>{ eventType: "vanish", who: sourceId, t }</code>, y <code>appear</code>
        para lo que vuelve o aún no está, de golpe en <code>t</code>, o progresivamente hasta <code>until</code>.</li>
      <li><strong>Solo ángulos.</strong> No se guarda en ninguna parte ningún tamaño real ni ninguna distancia real. Los metros
        se deducen, como desigualdades, de aquello por detrás o por delante de lo cual se dijo que pasó el fenómeno
        (<code>decor[].occludesSourceIds</code>).</li>
      <li><strong>Lo declarado prevalece sobre lo deducido.</strong> <code>occludesSourceIds</code> registra afirmaciones del testigo. Nada en este formato
        <em>puede</em> deducirlas: describe una apariencia en un campo de visión, no una posición en
        el espacio.</li>
      <li><strong>Ausente no es cero.</strong> Que no haya pista de sonido significa que nadie preguntó;
        <code>kind: "none"</code> significa que el testigo declaró no haber oído nada. La misma distinción
        recorre el tiempo y la nube de hielo.</li>
    </ul>
    <p class="small">Esta página es la referencia del formato. El razonamiento detrás de cada campo está en
      los comentarios de documentación de su tipo, con los que completan los extractos de arriba, y en el
      <a href="https://github.com/RR0/UfoAtHome">código fuente</a>.</p>
  </div>
</section>
`
  }

  private it(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
        <p>In UFO@home esistono due tipi di osservazione: quella che riferisce il testimone, e quelle che teorizzano gli investigatori, le <a data-concept="reading" href="/docs/format/readings/">letture</a>. Entrambe sfociano in simulazioni, che le confrontano con il reale, cioè con le circostanze note, simulate anch'esse.</p>
    <div class="uses">
${this.useCases.grid(this.useCases.observationCards("it"))}
    </div>

    <h2>Il file di osservazione (avanzato)</h2>
    <p>Che rappresenti una testimonianza o una lettura (un'interpretazione) di essa, un'osservazione ha proprietà proprie che permettono di rappresentarla. Queste proprietà possono essere esportate in un file di testo (JSON) sul tuo computer, o pubblicate su un server di tua scelta dove un lettore o un editor di UFO@home potrà leggerle.</p>

    <h3 id="a-whole-file">Esempio</h3>
    <p>La registrazione più piccola che esprima ancora qualcosa — un ovale silenzioso che attraversa il cielo in
      dodici secondi, in una data reale e in un luogo reale. Tutto il resto del formato è facoltativo, e
      tutto ciò che segue ha una funzione:</p>
    <pre data-json=""><code>${this.escape(this.example)}</code></pre>
    <p class="small">Per modificarlo e vederlo riprodotto, incollalo nell'<a href="/edit/">editor</a>,
      che completa ogni chiave del formato, propone le parole che ciascuna accetta, e
      dice ciò che il modello ne dice.</p>
    <p>È <a href="/demo-data/example-minimal.json"><code>/demo-data/example-minimal.json</code></a>
      su questo sito, quindi puoi scaricarlo, e
      <a href="/play/?file=https://ufoathome.org/demo-data/example-minimal.json">riprodurlo</a> prima di cambiare
      qualsiasi cosa. Nota che compaiono sia <code>angular</code> sia <code>bounds</code>: l'angolo è ciò che
      il file SIGNIFICA, e i pixel ne vengono ricavati di nuovo al caricamento — scrivi l'angolo, e lascia
      che una stima errata dei pixel venga corretta per te.</p>

    <h3>Qualificazione dei valori</h3>
    <p>Ogni valore di una registrazione può essere scritto nudo, il che significa che l'ha detto il testimone, o avvolto con la sua provenienza:</p>
    <pre data-json=""><code>{
  "durationSeconds": {
    "value": 15,
    "basis": "derived",
    "rationale": "da 13 a 18 s nella sintesi dell'inquirente; preso il punto medio"
  }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>value</code></td><td>Il valore stesso, come si scriverebbe nudo</td></tr>
      <tr><td><a href="#basis"><code>basis</code></a></td><td>Che tipo di valore è</td></tr>
      <tr><td><code>rationale</code></td><td>Perché, o come è stato ricavato: una stringa, o una per lingua (<code>{ "fr": "…", "en": "…" }</code>), perché un rapporto sul caso si legge nella lingua di chi lo legge</td></tr>
      <tr><td><a href="#source"><code>source</code></a></td><td>Su che cosa si fonda, ciò che qualcuno andrebbe a consultare</td></tr>
      <tr><td><a href="#how"><code>how</code></a></td><td>Come il testimone l'ha ottenuto, il che decide di quanto può scostarsi</td></tr>
      <tr><td><code>range</code></td><td>Fin dove ciò che si sa lo lascia andare: il minimo e il massimo di un numero (<code>[50, 52]</code>), <code>null</code> dal lato che nulla limita (<code>[350, null]</code>), o l'intervallo EDTF di una data (<code>"1976-06/1976-07"</code>). Una lettura può spostare il valore al suo interno, e contraddice ciò che si sa al di là. Senza di esso, un valore detto o ricavato è ciò che si sa, e uno supposto è libero</td></tr>
    </table>
    </div>
    <h4 id="basis"><code>basis</code>: il tipo di valore</h4>
    <p>I valori di <code>basis</code>, dal più indipendente dal racconto al più libero:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Valore</th><th>Significato</th></tr>
      <tr><td><code>established</code></td><td>Fissato al di fuori dell'osservazione e della ricostruzione: un documento, un registro, un rilievo, una misura fatta da altri al di fuori dell'evento (un radar, un'orbita pubblicata); <code>rationale</code> lo nomina</td></tr>
      <tr><td><code>measured</code></td><td>Letto su uno strumento durante l'osservazione, dal testimone o dall'inquirente: un orologio, una bussola, un calibro, una foto</td></tr>
      <tr><td><code>stated</code></td><td>Detto dal testimone: ciò che significa un valore nudo</td></tr>
      <tr><td><code>derived</code></td><td>Ricavato da ciò che è stato detto e da qualcosa di verificabile (la larghezza di una strada, una mappa, un disegno quotato); <code>rationale</code> dà il calcolo</td></tr>
      <tr><td><code>assumed</code></td><td>Scelto perché la ricostruzione abbia un valore, dove nulla lo fissa: <code>rationale</code> dice perché, <code>source</code> da dove è ricavata la supposizione. L'elenco di ciò che bisogna richiedere al testimone o al fascicolo</td></tr>
      <tr><td><code>fitted</code></td><td>Spostato, entro ciò che si sa, per vedere se un'ipotesi può adattarsi (<code>rationale</code> dice quale). Nulla viene mai confrontato con esso: spostarlo non è una contraddizione, e concordare con esso non è un risultato</td></tr>
    </table>
    </div>
    <p>Una lettura è giudicata rispetto a ogni valore che non sia <code>assumed</code> né <code>fitted</code>: se deve cambiarlo oltre il suo <code>range</code>, è una contraddizione. Un valore <code>assumed</code> o <code>fitted</code>, invece, può essere spostato liberamente.</p>
    <p>L'ordine di questa tabella dice quanto un valore è indipendente dal racconto, non quanto è preciso: un registro può essere vago, un'ora letta all'orologio da polso esatta. La sua precisione si dice con <code>range</code>.</p>
    <p>Un valore <code>measured</code> o <code>established</code> non deve nulla alla memoria del testimone: gli si applica l'errore della sua lettura, non una legge di percezione. Quando il suo <code>range</code> dà i due limiti, è quanto vale lo strumento, ed è ciò che conta. Altrimenti, ciò a cui si legge lo strumento indicato dal suo <code>how</code>, secondo le fonti (nessuna misurata sui testimoni; una graduazione letta alla sua tacca più piccola lo è a mezza tacca, JCGM 100:2008, la GUM):</p>
    <ul>
      <li>un'ora letta su un orologio (<code>clock</code>), al minuto: a mezzo minuto. Lo scarto dell'orologio stesso non c'è, mancando una cifra che lo dica: va nel <code>range</code>;</li>
      <li>un'altezza: un clinometro (<code>clinometer</code>) al quarto di grado (specifica del Suunto PM-5), un telefono (<code>phone</code>) a 1,7° (Lee 2013);</li>
      <li>una direzione: una bussola (<code>compass</code>) graduata ogni 2° a 1°, un telefono a 12° non calibrato (IPIN 2013; 2,6° all'aperto una volta calibrato, Lee 2013). Una declinazione magnetica ignorata si aggiunge;</li>
      <li>uno <code>instrument</code> non indicato: il più ampio del suo tipo, perché non sapere quale fosse è non saperne più che del peggiore;</li>
      <li>una dimensione angolare misurata su un'immagine: un elemento di ciò che lo strumento risolve a quel campo, e solo un limite al di sotto. Senza risoluzione nota (a occhio nudo, o su un'immagine senza inquadratura), un quinto: una convenzione, che nessuna fonte quantifica.</li>
    </ul>
    <h4 id="source"><code>source</code>: su che cosa si fonda</h4>
    <p>I tipi di <code>source</code>, uno solo alla volta (nessuno per un valore <code>fitted</code>, adattato dall'autore di una lettura per mettere alla prova un'ipotesi, che è da dove viene; per un valore <code>assumed</code>, ciò da cui è ricavata la supposizione):</p>
    <div class="table-scroll">
    <table>
      <tr><th>Tipo</th><th>Campi</th></tr>
      <tr><td><code>said</code></td><td><code>{ interview, segment, range }</code>: il passaggio di un'intervista del caso, <code>interview</code> essendo l'<code>id</code> di quell'evento e <code>segment</code> il turno di parola. Un valore che il testimone ha corretto cita l'intervista più recente, gli altri la prima: ciò che è cambiato si legge in ciò che cita ciascun valore</td></tr>
      <tr><td><code>document</code></td><td><code>at</code> (una pagina, il numero di una domanda) e <code>url</code></td></tr>
      <tr><td><code>picture</code></td><td>L'<code>id</code> dell'immagine della registrazione su cui è stato misurato</td></tr>
      <tr><td><code>tool</code></td><td>Ciò che l'ha misurato o calcolato: IPACO, QGIS, un teodolite</td></tr>
    </table>
    <p>Un <code>basis</code> non si accorda con ogni <code>source</code>: un valore <code>established</code> non si fonda mai su <code>said</code>, perché ciò che il testimone ha detto è il racconto stesso. È <code>stated</code>, o <code>derived</code> quando ne è ricavato. Nemmeno un valore <code>fitted</code> nomina una fonte. L'editor propone <code>stated</code> quando si sceglie un passaggio per l'uno o per l'altro, e il validatore segnala entrambe le coppie.</p>
    </div>
    <h4 id="how"><code>how</code>: come il testimone l'ha ottenuto</h4>
    <p>I valori di <code>how</code>, secondo il tipo di valore:</p>
    <div class="table-scroll">
    <table>
      <tr><th>Tipo di valore</th><th>Valori</th></tr>
      <tr><td>Ora o durata</td><td><code>clock</code>, <code>anchored</code> (a un evento), <code>estimated</code></td></tr>
      <tr><td>Dimensione</td><td><code>shown-on-the-spot</code>, <code>arm-length-gauge</code>, <code>recalled-object</code> («come la Luna piena»: confrontata con una cosa nota, non stimata a braccio teso, cosa che un testimone sovrastima da tre a quattro volte)</td></tr>
      <tr><td>Altezza</td><td><code>clinometer</code>, <code>phone</code>, <code>instrument</code> (non indicato), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Direzione</td><td><code>compass</code>, <code>phone</code>, <code>instrument</code> (non indicato), <code>landmark</code>, <code>estimated</code></td></tr>
      <tr><td>Distanza</td><td><code>occlusion</code>, <code>known-size</code>, <code>triangulation</code>, <code>estimated</code></td></tr>
    </table>
    </div>
    <p>Nell'editor, tutto questo si scrive nella finestra della pastiglia di base del valore. I passaggi proposti sono le interviste del caso, le immagini quelle della registrazione. Gli oggetti seguiti in un video (Foto, <em>Oggetti del video</em>) si scrivono con la loro prima direzione e la loro dimensione <code>measured</code>, con il video nominato nella giustificazione.</p>

    <h3>Sezioni</h3>
    <p>Le sezioni del file sono descritte qui di seguito una per una, nell'ordine delle schede dell'editor. Ciascuna ha per titolo la proprietà del file (o le proprietà) che ne contiene l'essenziale, e riunisce i campi di uno stesso argomento; nel file, tutti questi campi sono allo stesso livello.</p>

    <h4 id="summary"><code>description</code>: il riepilogo</h4>
    <p>Ciò che identifica l'osservazione e la presenta: il suo identificatore, il suo racconto in prosa, ciò che la rappresenta dove è solo citata, i suoi tag e le sue fonti.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>version</code></td><td>La versione del formato: <code>4</code> (vedi Versioni del formato)</td></tr>
      <tr><td><code>id</code></td><td>Quale resoconto è, unico fra tutte le registrazioni ovunque: il giorno, poi chi l'ha visto (<code>"1964-04-24-ZamoraLonnie"</code>), o il luogo per un testimone anonimo (<code>"1964-04-24-Socorro"</code>). Ciò con cui un caso lo designa non è questo id ma quello del suo evento (vedi più sotto).</td></tr>
      <tr><td><code>description</code></td><td>Il resoconto in prosa — una stringa, o una per lingua (vedi sotto)</td></tr>
      <tr><td><code>image</code>, <code>summary</code>, <code>summaryTime</code></td><td>Ciò che rappresenta l'osservazione dove è solo collegata e mai riprodotta: la scheda che mostra un link condiviso (vedi <a href="/docs/share/">Condividere</a>). <code>image</code> è un'immagine, un indirizzo (assoluto, relativo al file, o un percorso RR0 dalla radice del sito); <code>summary</code> una o due frasi, una stringa o una per lingua. Assenti, la scheda mostra il logo e dice chi l'ha vista, in quale caso e quando, per quanto lo dica il file. <code>summaryTime</code> è il secondo della registrazione in cui si fotografa l'immagine della scheda (0 per default: la prima immagine), per una registrazione la cui prima immagine non mostra il fenomeno; solo lo strumento di cattura del progetto lo legge, mai il lettore</td></tr>
      <tr><td><code>tags</code></td><td>Un elenco di stringhe, scritte in inglese: sono termini tecnici, e due registrazioni che ne condividono uno devono coincidere su di esso. A ogni lettore vengono mostrati nella sua lingua quando se ne conosce una traduzione, come avviene oggi per ${this.tags()}. L'elenco non è chiuso: qualsiasi altro viene mostrato come è scritto, e i codici di classificazione (<code>"RR3"</code>, <code>"NL"</code>) o i riferimenti di caso (<code>"Blue Book 8729"</code>) si scrivono così come sono. Uno cambia la riproduzione: <code>paralysis</code> tiene immobile la vista del testimone</td></tr>
      <tr><td><code>sources</code></td><td>Dove leggere il resoconto così come è stato dato, nella forma di una <a href="https://www.npmjs.com/package/@rr0/data">fonte RR0</a>: <code>[{ type, title, authors, url, publication: { publisher, time }, index }]</code>, con <code>type</code> <code>book</code> o <code>article</code>, o niente per una pagina web o un post, che è allora solo il suo <code>url</code>. Mostrate nel pannello <q>?</q> del lettore, come link quando hanno un indirizzo; riprese così come sono in un fascicolo RR0</td></tr>
    </table>
    </div>

    <h4 id="witness"><code>observer</code>: il testimone</h4>
    <p>Chi l'ha visto, e come è stato raccolto il suo racconto: vedi anche <a data-concept="witness" href="/docs/witness/">Il testimone</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>observer</code></td><td><code>{ id, title, lastName, firstNames }</code>, tutti facoltativi; da omettere del tutto per un testimone anonimo. <code>id</code> è un riferimento alla persona (su RR0, la sua directory: <code>"ZamoraLonnie"</code>); gli altri campi la descrivono quando non ha ancora un <code>id</code></td></tr>
      <tr><td><code>account</code></td><td>Chi l'ha visto e come ha viaggiato il resoconto: <code>observerAgeYears</code> (all'epoca), <code>observerBirth</code> (data di nascita, tenuta in fase con esso), <code>observerPerception</code> (visione dei colori, alcol, stanchezza: solo ciò che differisce da un testimone tipico), <code>observerOccupation</code>, <code>source</code> (come è arrivato a chi ha scritto la registrazione: <code>on-site</code>, <code>interview</code>, <code>telephone</code>, <code>questionnaire</code>, <code>letter</code>, <code>social-media</code>, <code>press</code>) e <code>followedUp</code> (se il testimone è stato ricontattato in seguito), e per i metodi di valutazione (vedi <a href="https://rr0.org/science/crypto/ufo/enquete/methode/Ballester-Guasp.html">Ballester-Guasp</a>): <code>observerOccupationKind</code> (<code>student</code>, <code>worker</code>, <code>farmer</code>, <code>homemaker</code>, <code>merchant</code>, <code>business</code>, <code>employee</code>, <code>artist</code>, <code>technician</code>, <code>police</code>, <code>pilot</code>, <code>military</code>), <code>observerGraduate</code>, <code>enquiryMinutes</code> (tempo passato dall'inquirente con il testimone), <code>observersRelation</code> (<code>friends</code>, <code>family</code>, <code>professional</code>, <code>none</code>), <code>activity</code> (<code>leisure</code>, <code>travelling</code>, <code>cultural</code>, <code>working</code>) e <code>strangeness</code> (ciascuno dei sette fattori giudicati dagli inquirenti, vero o falso: <code>appearance</code>, <code>movement</code>, <code>incongruity</code>, <code>detection</code>, <code>close</code>, <code>beings</code>, <code>traces</code>), e <code>physicalTraces</code> (le tracce segnalate sul posto, spiegate o no da allora: ciascuna un <code>id</code>, un <code>kind</code> (<code>burn</code>, <code>imprint</code>, <code>vegetation</code>, <code>soil</code>, <code>residue</code>, <code>other</code>) e un <code>title</code>)</td></tr>
    </table>
    </div>

    <h4 id="location"><code>place</code>: il luogo</h4>
    <p>Dove è accaduto, e le strade che la mappa non ha.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>place</code></td><td>Dove è successo, come gli eventi di RR0 scrivono un luogo (il <code>PlaceJson</code> di <a href="https://www.npmjs.com/package/@rr0/place"><code>@rr0/place</code></a>): <code>{ said, name, locations: [{ lat, lng }] }</code>, dove <code>said</code> è il luogo in cui il testimone dice di essersi trovato, con le sue parole (<code>"vicino a Grenoble, rue des Alliés"</code>), e <code>name</code> il nome completo del luogo da cui sono state ricavate le coordinate. Una ricerca non sostituisce mai <code>said</code>: delle coordinate trovate da un geocodificatore sono <code>derived</code>, con il geocodificatore come <code>source</code> e, per un luogo che è un'area (una città), quell'estensione come <code>range</code>; il testimone posto al centro di un tale luogo vi si trova per supposizione (<code>assumed</code>)</td></tr>
      <tr><td><code>roads</code></td><td>Le strade o i sentieri che disegna la pianta del resoconto stesso, quando la mappa non li ha: <code>[{ id, title, surface, widthM, path, source }]</code>, dove <code>surface</code> è <code>paved</code>, <code>gravel</code> o <code>dirt</code>, <code>path</code> la linea mediana come <code>[{ eastM, northM }]</code> dal luogo del testimone all'inizio, e <code>source</code> la pianta o il rilievo da cui è stata ricavata. Lette come oggetti del <code>decor</code> del tipo <code>road</code>, con gli stessi campi (<code>sizeM.widthM</code> per la larghezza), e riscritte così; una strada dello scenario può anche portare il suo traffico (vedi i campi di contesto)</td></tr>
    </table>
    </div>

    <h4 id="date"><code>time</code>: la data</h4>
    <p>Quando è accaduto e quanto è durato.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>time</code>, <code>endTime</code></td><td>La data scritta in <a href="https://www.loc.gov/standards/datetime/">EDTF</a>, nell'ora legale di <code>utcOffsetHours</code>, come la scrivono gli eventi di RR0: <code>"1964-04-24T17:50"</code>, <code>"1954"</code>, <code>"1948-07-24T02:45~"</code> (approssimativa), <code>"2025-06?"</code> (incerta), <code>"1965-07-01%"</code> (entrambe), <code>"19XX"</code> (un anno mascherato), <code>"2022-21"</code> (la primavera del 2022), o <code>"05:00"</code> da solo per un'ora ricordata senza la sua data. Ogni parte è facoltativa partendo da destra: è così che il formato esprime “1954” o “verso le 05:00”. È un sottoinsieme di EDTF (livello 0, questi qualificatori sull'intera data, anni mascherati, stagioni); <a href="https://www.npmjs.com/package/@rr0/time"><code>@rr0/time</code></a> è il modello EDTF completo di RR0, in cui gli strumenti di UFO@home convertono le date di una registrazione</td></tr>
      <tr><td><code>durationSeconds</code></td><td>Un'alternativa a <code>endTime</code>, e prevale se sono date entrambe</td></tr>
      <tr><td><code>durationText</code></td><td>La durata come è stata enunciata quando non era esatta: una durata ISO 8601 con un dubbio (<code>PT10M~</code>) o un intervallo (<code>PT5M/PT10M</code>). <code>durationSeconds</code> è allora l'unica durata a cui si riproduce, scelta a partire da essa</td></tr>
      <tr><td><code>utcOffsetHours</code></td><td>L'ora LEGALE su cui era regolato l'orologio del testimone (+1 per la Francia nel 1965). Se manca, viene approssimata dalla longitudine, che non può conoscere l'ora legale né un passaggio all'ora estiva</td></tr>
      <tr><td><code>timeZone</code></td><td>Il fuso IANA da cui è stato ricavato lo scarto (<code>"Europe/Paris"</code>): la regola, mentre <code>utcOffsetHours</code> è il numero che dava a quella data. Per collocare il cielo si legge solo il numero; il fuso è ciò che permette di ricavare di nuovo lo scarto quando la data cambia</td></tr>
    </table>
    </div>

    <h4 id="environment"><code>decor</code>: l'ambiente</h4>
    <p>Gli spostamenti del testimone e ciò che ha fatto, lo strumento, lo scenario e i veicoli: vedi <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.it}</a>.</p>

    <h4 id="sky"><code>skyEvents</code>, <code>weatherTrack</code>: il cielo</h4>
    <p>Ciò che è accaduto nel cielo, e il meteo con le sue nuvole: vedi <a href="/docs/format/context/#events-of-the-sky">gli eventi del cielo</a> e <a href="/docs/format/context/#the-weather-and-its-clouds">il meteo</a>.</p>

    <h4 id="phenomenon"><code>timeline</code>: il fenomeno</h4>
    <p>Le forme del fenomeno, dove erano e quanto grandi, le dice istante per istante la <a href="/docs/format/timeline/">timeline</a>. Ciò che il fenomeno può essere stato è una <a data-concept="reading" href="/docs/format/readings/">lettura</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>timeline</code></td><td>Ciò che è stato visto, istante per istante: una delle proprietà più importanti di un'osservazione, descritta nella <a href="/docs/format/timeline/">sua pagina</a></td></tr>
      <tr><td><code>milestones</code></td><td>I momenti con un nome del resoconto, mostrati sulla barra di riproduzione: <code>[{ t, label, note }]</code>, dove <code>label</code> è la lettera o il numero che usa il resoconto stesso (<code>"A"</code>, <code>"B"</code>) o un paio di parole, e <code>note</code> ciò che è accaduto allora, con le parole del resoconto quando possibile (una stringa, o una per lingua)</td></tr>
    </table>
    </div>

    <h4 id="sound"><code>soundTrack</code>: il suono</h4>
    <p>La traccia sonora: vedi <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.it}</a>.</p>

    <h4 id="pictures"><code>references</code>: le foto</h4>
    <p>Le foto del luogo poste sulla scena (<code>references</code>): vedi <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.it}</a>.</p>

    <h2>Più testimoni: il caso</h2>
    <p>Ogni testimone ha una registrazione propria, e una registrazione non dice a quale caso
      appartiene: un resoconto sta in piedi da solo. Ciò che li mostra insieme è il
      <strong>caso</strong>, che li nomina: il
      <code>case.json</code> di un fascicolo <a href="https://rr0.org">RR0</a>, che indica il
      titolo, la data e la classificazione del caso, ed elenca tutto ciò che vi è accaduto come
      <code>events</code>. I suoi eventi di tipo <code>sighting</code> sono i suoi resoconti, ciascuno dei quali
      punta alla registrazione di un testimone:</p>
    <pre data-schema="case"><code>{
  "id": "ChilesWhitted",
  "title": "Chiles et Whitted",
  "time": "1948-07-24 02:45",
  "events": [
    { "type": "event", "eventType": "sighting", "url": "observer-chiles.json" },
    { "type": "event", "eventType": "sighting", "url": "observer-whitted.json" }
  ]
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>id</code></td><td>L'identificativo proprio del caso. Su rr0.org è la directory del fascicolo e può essere omesso; un file di caso a sé stante lo indica</td></tr>
      <tr><td><code>title</code>, <code>time</code></td><td>Il nome del caso, e quando è avvenuto come RR0 scrive un'ora (<code>"1948-07-24 02:45"</code>, <code>"1954"</code>). Il lettore designa un caso che apre con il suo titolo</td></tr>
      <tr><td><code>events</code></td><td>La cronologia del caso. Vengono riprodotti solo i <code>sighting</code>, ciascuno tramite il suo <code>url</code>, letto rispetto all'indirizzo del file di caso stesso (così lo stesso caso funziona dalla pagina del suo fascicolo e da qualsiasi altro luogo); quelli contrassegnati da <code>interpretationOf</code> sono letture di uno di essi (vedi <a href="/docs/format/readings/#another-reading-an-interpretation-is-another-sighting">${DocsFormatReadingsPage.TITLE.it}</a>); gli altri (un articolo, un filmato, una confessione) sono gli eventi ordinari di RR0. Un evento porta un <code>id</code> quando una lettura lo designa, e solo allora: appartiene al caso, quindi deve essere unico fra gli eventi del caso e in nessun altro posto, e un riferimento si legge nel file che lo scrive. Un <code>interpretationOf</code> che nessun evento porta è letto, come prima, come l'<code>id</code> che dichiara una registrazione che il caso elenca; quello che non corrisponde a nessuno dei due è un difetto del caso, che il lettore segnala sulla sua console, l'editor sopra le sue registrazioni, e il <code>validate.py</code> dello skill quando gli si dà il file del caso.</td></tr>
      <tr><td><code>image</code>, <code>summary</code></td><td>Ciò che mostra un link condiviso al caso, come per una registrazione (vedi <a href="/docs/share/">Condividere</a>): un'immagine, e una o due frasi, una stringa o una per lingua</td></tr>
    </table>
    </div>
    <p>Dallo a <code>&lt;rr0-sighting src&gt;</code> o al lettore, e ogni testimone potrà essere
      scelto da un elenco. Una registrazione può essere data direttamente, senza caso, ma un caso con un solo
      avvistamento funziona allo stesso modo e nomina ciò che mostra. Provalo con
      <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>
      (<a href="/play/?file=https://ufoathome.org/demo-data/case-chiles-whitted.json">riproducilo</a>).</p>

    <h2>Dirlo in più di una lingua</h2>
    <p>Una registrazione passa da un lettore all'altro, quindi ogni campo scritto da un autore può contenere
      una stringa per lingua invece di una sola: <code>description</code>, il <code>title</code> di una forma
      o di un elemento dello scenario, e il <code>label</code> e la <code>note</code> di una tappa.</p>
    <pre data-json=""><code>{
  "description": {
    "fr": "Tout le compte rendu de Lonnie Zamora, d'un seul tenant…",
    "en": "Lonnie Zamora's whole account, of a piece…"
  }
}</code></pre>
    <p>Le chiavi sono etichette di lingua come le fornisce un browser (<code>fr</code>, <code>en</code>,
      <code>pt-BR</code>), e nessuna è obbligatoria. Una stringa semplice resta perfettamente valida e
      significa “nella lingua in cui è stata scritta” — come ogni registrazione fatta prima di questo.
      Un lettore le cui lingue non sono nessuna di quelle presenti riceve ciò che il file HA invece
      di un campo vuoto: una traduzione mancante non deve mai trasformare qualcosa che il testimone
      ha detto in qualcosa che non ha detto.</p>
    <p>La lingua che riceve un lettore è quella del suo browser, a meno che la pagina non dica altrimenti: un
      <code>lang</code> sull'elemento stesso, o su qualsiasi cosa intorno a esso, viene preso per primo — un
      articolo che dichiara la propria lingua ha già detto in quale lingua il suo lettore lo sta leggendo.
      L'elenco del browser viene dopo, quindi dichiararne una impone una scelta senza scartare le
      altre.</p>
    <p>L'editor mostra una sola lingua, quella del lettore, e scrivendo tocca solo quella —
      quindi aprire un file nell'altra lingua e scrivere è il modo in cui si aggiunge una traduzione, e un
      autore non può cancellare quella di un altro.</p>

        ${this.further("it")}

    <h2>Verificare un file</h2>
    <p>Il formato è pubblicato anche come <a href="${new URL(FormatVersion.schemaUrl("sighting")).pathname}">JSON Schema</a>,
      generato dagli stessi tipi del lettore: ogni chiave che conosce, ciò che ciascuna può
      contenere, e le parole che accetta un elenco chiuso. Una chiave scritta male o un valore
      sconosciuto non lo superano. Non dice nulla di ciò che si può omettere, che è una questione di senso a cui
      risponde questa pagina. Per vedere il risultato, apri il file nel <a href="/play/">lettore</a>,
      da un link, o dal tuo disco con le immagini e i modelli che nomina. Il lettore
      lo verifica allo stesso modo al caricamento, e indica dietro un ⚠ sull'immagine ciò che non ha potuto riprodurre
      così come è scritto: una chiave che nulla legge, una parola fuori dal suo elenco, e ciò che ha dovuto
      inventare perché il primo fotogramma chiave di una forma lo ometteva (un campo mantenuto dal
      fotogramma chiave precedente è la <a href="#four-rules-that-decide-what-a-file-means">prima delle quattro regole</a> più sotto, non un problema).</p>

    <h3>Versioni del formato</h3>
    <p>Un file indica la versione del suo formato in <code>version</code>: <code>4</code> da novembre 2026. È la versione del FORMATO, non quella di UFO@home: aggiungere un campo non la
      cambia, poiché un lettore ignora ciò che non conosce. Cambia solo il giorno in cui un campo cambia senso o forma.</p>
    <p>Un lettore legge UNA sola versione e rifiuta qualsiasi altra, più recente o più vecchia, con un messaggio che lo dice,
      anziché riprodurre qualcosa di diverso da ciò che il file dice. Le versioni precedenti non vengono convertite alla
      lettura: un file scritto in una di esse viene portato avanti con uno strumento, <code>scripts/migrate-recordings.ts</code>,
      fuori dal lettore, e un file condiviso sotto una versione precedente continua a riprodursi perché una condivisione fissa
      l'UFO@home che lo legge (vedi <a href="/docs/share/">Condividere</a>).</p>
    <p>Che cosa ha cambiato ogni versione, ed è ciò che quello strumento conosce. La versione 2 scrive <code>time</code> ed
      <code>endTime</code> come testo EDTF anziché come campi di una data (<code>{ "year": 1964, "month": 4, … }</code>), e
      <code>place</code> come un luogo anziché come un elenco di posizioni ciascuna con il proprio nome, perché una
      registrazione e un evento di RR0 dicano «quando» e «dove» allo stesso modo. La versione 3 dice di chi è ogni evento
      tramite un id (<code>who</code>, vedi gli eventi in <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.it}</a>), e scrive un gruppo di forme come <code>{ id, members }</code>
      anziché l'elenco dei suoi membri; le forme che un <code>blink</code> elencava nelle sue <code>parts</code> diventano un
      gruppo a sé. La versione 4 chiama <code>snapshots</code> ciò che la versione 3 chiamava <code>frozen</code>, poiché ciò che
      contiene è una copia di quanto hanno risposto le fonti, non l'originale congelato da qualche parte. La versione 5 dice il veicolo su cui si trovava il testimone come un veicolo della scenografia, su cui siede il testimone, dove la versione 4 aveva per lui un campo <code>vehicle</code>, non disegnato: un solo veicolo, regolato in un solo punto, il testimone dentro o fuori.</p>
    <p>Ogni versione ha il suo schema, a un indirizzo che la nomina:
      <code>https://ufoathome.org/schema/5/sighting.schema.json</code> (e
      <code>case.schema.json</code>, <code>interview.schema.json</code> accanto).
      <code>/sighting.schema.json</code> è sempre la versione corrente. Un file può nominare quella
      secondo cui è stato scritto in <code>"$schema"</code>, che editor come VS Code usano per
      verificarlo durante la digitazione; il lettore non lo legge.</p>

    <h2 id="larger-ones-to-read">Altri esempi, più completi</h2>
    <p>Ogni demo di questo sito è un semplice file che puoi aprire. Questi otto sono quelli che vale la pena
      leggere per vedere come è costruita una registrazione reale:</p>
    <div class="table-scroll">
    <table>
      <tr><th>File</th><th>Che cosa guardarci</th></tr>
      <tr><td><a href="/demo-data/observer-chiles.json"><code>observer-chiles.json</code></a></td><td>Un caso reale: un testimone, una delle due registrazioni elencate da <a href="/demo-data/case-chiles-whitted.json"><code>case-chiles-whitted.json</code></a>, otto fotogrammi chiave, un <code>weatherTrack</code> consultato con il suo <code>weatherSource</code></td></tr>
      <tr><td><a href="/demo-data/sky-test-halos.json"><code>sky-test-halos.json</code></a></td><td>Nessun fenomeno: un cielo preparato una volta (un solo fotogramma chiave di <code>weatherTrack</code>, un velo di cirrostrati e l'allineamento dei suoi cristalli), fotografato con un <code>instrument</code>, un telefono, il cui <code>observerTrack</code> ruota, si inclina, rolla e zooma, e sposta con sé i riflessi dell'obiettivo</td></tr>
      <tr><td><a href="/demo-data/sky-test-clouds.json"><code>sky-test-clouds.json</code></a></td><td>Tre strati di nuvole con altitudine, spessore, dimensione, densità e vento in metri, che evolvono sulla linea temporale del meteo — e nel primo una voce <code>instances</code>: una nuvola del campo, collocata e dimensionata in metri, che cresce e si scurisce nel corso dei due minuti</td></tr>
      <tr><td><a href="/demo-data/sky-test-aircraft.json"><code>sky-test-aircraft.json</code></a></td><td>Un <code>instrument</code>, un <code>exposureSeconds</code> e un <code>iso</code>, e un aeromobile di <code>decor</code> con una <code>track</code> e nove <code>lights</code> alle loro cadenze di lampeggio reali, fari di atterraggio compresi</td></tr>
      <tr><td><a href="/demo-data/sky-test-reentry.json"><code>sky-test-reentry.json</code></a></td><td>Nessun fenomeno: <code>skyEvents</code> con una <code>reentries</code>, il lanciatore di Zond 4 che si disintegra sopra il Kentucky nel 1968, il percorso derivato e orario, quote e luminosità supposti, ogni valore con la sua provenienza</td></tr>
      <tr><td><a href="/demo-data/observer-csg2-falcon.json"><code>observer-csg2-falcon.json</code></a></td><td>Il resoconto di Ron Lee (SeeSat-L) del secondo stadio che lanciò CSG-2 (Falcon 9, 31 gennaio 2022), visto da Falcon (Colorado) mentre frenava per lasciare l'orbita e scaricava i serbatoi ruotando: <code>skyEvents</code> con una <code>launches</code> con <code>jets</code>, l'orbita tratta dagli elementi Space-Track di CSG-2, la frenata, gli scarichi e la rotazione supposti con la loro provenienza; una delle tre viste di <a href="/demo-data/case-csg2.json"><code>case-csg2.json</code></a>, le altre la sua ascesa vista da Nassau e la sua fine vista da Oklahoma City, testimoni supposti</td></tr>
      <tr><td><a href="/demo-data/sky-test-laser-meudon.json"><code>sky-test-laser-meudon.json</code></a></td><td>Nessun fenomeno: <code>skyEvents</code> con un <code>beams</code>, il laser verde da 10 W che l'Osservatorio di Parigi sparò dalla sua cupola di Meudon a quella di Parigi il 9 ottobre 2026, visto dal parco di Meudon, l'altezza dell'emettitore e l'apertura supposte con la loro provenienza, la luce calcolata</td></tr>
      <tr><td><a href="/demo-data/instrument-instamatic.json"><code>instrument-instamatic.json</code></a></td><td>Lo stesso avvistamento di <code>observer-socorro.json</code>, cambiato in un solo campo. Confronta i due</td></tr>
    </table>
    </div>

    <h2>Quattro regole che decidono che cosa significa un file</h2>
    <ul class="plain">
      <li><strong>I campi discreti vengono mantenuti, quelli continui interpolati.</strong> Una forma omessa in
        un fotogramma chiave successivo resta com'era, e così qualsiasi campo che un fotogramma chiave omette in una forma
        che invece indica di nuovo: un fotogramma chiave che dà solo un nuovo <code>aim</code> sposta la forma e mantiene
        tutto il resto (indicare di nuovo <code>bounds</code> senza <code>aim</code> né
        <code>angular</code> viene inteso come spostarla tramite i suoi pixel); una il cui primo fotogramma chiave è a cinque secondi è già
        dipinta, in quello stato, da zero. Per fare in modo che qualcosa smetta di essere visibile, dagli un fotogramma chiave con
        <code>transparency: 1</code>; oppure, senza toccare i
        suoi fotogrammi chiave, dillo con un evento: <code>{ eventType: "vanish", who: sourceId, t }</code>, e <code>appear</code>
        per ciò che torna o non c'è ancora, di colpo a <code>t</code>, o gradualmente fino a <code>until</code>.</li>
      <li><strong>Solo angoli.</strong> Nessuna dimensione reale e nessuna distanza reale sono memorizzate da nessuna parte. I metri
        vengono ricavati, come disuguaglianze, da ciò dietro o davanti a cui si è detto che il fenomeno passava
        (<code>decor[].occludesSourceIds</code>).</li>
      <li><strong>Il dichiarato prevale sul dedotto.</strong> <code>occludesSourceIds</code> registra affermazioni del testimone. Niente in questo formato
        <em>può</em> dedurle: descrive un aspetto in un campo visivo, non una posizione nello
        spazio.</li>
      <li><strong>Assente non è zero.</strong> Nessuna traccia sonora significa che nessuno l'ha chiesto;
        <code>kind: "none"</code> significa che il testimone ha riferito di non aver sentito nulla. La stessa distinzione
        attraversa il meteo e la nube di ghiaccio.</li>
    </ul>
    <p class="small">Questa pagina è il riferimento del formato. Il ragionamento dietro ogni campo si trova nei
      commenti di documentazione del suo tipo, con cui si completano gli estratti qui sopra, e nel
      <a href="https://github.com/RR0/UfoAtHome">codice sorgente</a>.</p>
  </div>
</section>
`
  }
}
