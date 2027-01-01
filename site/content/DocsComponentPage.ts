import { DocsSection } from "./DocsSection.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"

const visionSources = {
  resolution: "https://pubmed.ncbi.nlm.nih.gov/8729566/",
  colour: "https://pmc.ncbi.nlm.nih.gov/articles/PMC1179877/",
  stars: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8389526/",
  optics: "https://www.usa.canon.com/learning/training-articles/training-articles-list/reading-and-understanding-lens-mtf-charts",
  model: "https://github.com/RR0/UfoAtHome/blob/master/docs/vision-optics.md"
}

/** One component's own page: what it is for, the markup it takes, and its members in full. */
interface ComponentDoc {
  slug: string
  /** The tag itself, which is also the page's title — the thing a reader is looking for. */
  tag: string
  /** What it is for, in the half-sentence that used to follow the tag in the old single page. */
  lede: Said<string>
  description: Said<string>
  body: Said<string>
  /** The export subpath and the bundle's own file name, for the reminder at the foot of the page. */
  subpath: string
  size: Said<string>
  /** The events this component itself dispatches, when it dispatches any. They sat in one table on
   * the hub, which could not say who fired them — and each of them has exactly one emitter, so the
   * answer is the page it is on. */
  events?: Said<string>
}

/**
 * One component's documentation, as a section of the page about what it shows or edits (see `section`, used by DocsFormatPage). It was a page
 * of its own under `/docs/components/`, which now redirects to that section.
 *
 * They were four sections of one page, and the trouble was not the length but that everything
 * about all of them was in front of you at once: somebody wanting to know what `<rr0-scene>` answers to
 * scrolled through the whole authoring toolbar to find out. What you need from one of them is
 * never what you need from the other two at the same moment.
 *
 * One class rather than three: the three differ only in their prose, and three near-identical classes
 * would be four places to keep a breadcrumb and a hero in step.
 */
export class DocsComponentPage extends DocsSection {

  readonly meta: PageMeta

  constructor(private readonly doc: ComponentDoc) {
    super()
    this.meta = {
      slug: doc.slug,
      navLabel: { en: `<${doc.tag}>`, fr: `<${doc.tag}>`, es: `<${doc.tag}>`, it: `<${doc.tag}>` },
      title: { en: `<${doc.tag}>`, fr: `<${doc.tag}>`, es: `<${doc.tag}>`, it: `<${doc.tag}>` },
      description: doc.description,
      asideFromNav: true,
      asideFromFooter: true
    }
  }

  /**
   * The component's documentation as a section of the page it belongs to, rather than a page of its own: the technical part of the page about
   * the thing the component shows or edits. Its own heading is a level-3 title, and the headings under it are lowered to follow.
   */
  section(language: SiteLanguage): string {
    const stripped = (this.doc.body[language] + this.events(language) + this.integration(language))
      .replace(/<section class="band">\s*<div class="wrap prose-wide">/g, "")
      .replace(/<\/div>\s*<\/section>/g, "")
    const lowered = stripped.replace(/<(\/?)h([2-4])\b/g, (_whole, slash: string, level: string) => `<${slash}h${Number(level) + 2}`)
    return `
    <h3><code>&lt;${this.doc.tag}&gt;</code></h3>
    <p>${this.doc.lede[language]}</p>${lowered}`
  }

  render(language: SiteLanguage): string {
    // The way back is the components hub, not the documentation hub: it is the page these were
    // reached from, and the one holding what they have in common (the events, the imports).
    return this.hero(language, this.meta.title, this.doc.lede, {
      href: "/docs/components/",
      label: { en: "The components", fr: "Les composants", es: "Los componentes", it: "I componenti" }
    }) + this.doc.body[language] + this.events(language) + this.integration(language)
  }

  /** What this component fires, if anything. On its own page rather than in one table over all
   * four, because a table of every event on the site cannot say which element to listen on — and
   * that is the only thing a reader needs from it. */
  private events(language: SiteLanguage): string {
    const events = this.doc.events?.[language]
    return events === undefined ? "" : `
<section class="band">
  <div class="wrap prose-wide">
    <h2>${({ en: "What it fires", fr: "Ce qu'il émet", es: "Lo que emite", it: "Cosa emette" })[language]}</h2>
    ${events}
  </div>
</section>
`
  }

  /** The same two lines as everywhere else, with this component's own name filled in. Repeated on
   * each page on purpose: somebody who came here for one component should not have to go back to
   * the hub to find out how to load the thing they have just read about. */
  private integration(language: SiteLanguage): string {
    const tag = this.doc.tag
    const heading: Said<string> = {
      en: "Putting it in your page",
      fr: "L'intégrer",
      es: "Ponerlo en tu página",
      it: "Inserirlo nella tua pagina"
    }
    const prose: Said<string> = {
      fr: `${tag === "rr0-sighting-editor" ? "" : `<code>sighting.json</code> est un <a href="/docs/format/">fichier d'observation</a>. `}Ou, après <code>npm install @rr0/ufoathome</code> : <code>import "@rr0/ufoathome/${this.doc.subpath}"</code>.
         Le bundle pèse ${this.doc.size.fr} compressé et enregistre le tag lui-même — rien d'autre à appeler.
         <a href="/docs/format/components/#putting-one-in-your-application">La présentation plus haut</a> dit ce que cela suppose par ailleurs,
         et <a href="/docs/share/">partager une observation</a> a l'exemple complet, à essayer et à copier.`,
      en: `${tag === "rr0-sighting-editor" ? "" : `<code>sighting.json</code> is a <a href="/docs/format/">sighting file</a>. `}Or, after <code>npm install @rr0/ufoathome</code>: <code>import "@rr0/ufoathome/${this.doc.subpath}"</code>.
         The bundle is ${this.doc.size.en} gzipped and registers the tag itself — nothing else to call.
         <a href="/docs/format/components/#putting-one-in-your-application">The overview above</a> says what else that involves, and
         <a href="/docs/share/">sharing a sighting</a> has the whole example, to try and to copy.`,
      es: `${tag === "rr0-sighting-editor" ? "" : `<code>sighting.json</code> es un <a href="/docs/format/">archivo de avistamiento</a>. `}O bien, tras <code>npm install @rr0/ufoathome</code>: <code>import "@rr0/ufoathome/${this.doc.subpath}"</code>.
         El bundle pesa ${this.doc.size.es} comprimido con gzip y registra la etiqueta por sí mismo — no hay nada más que llamar.
         <a href="/docs/format/components/#putting-one-in-your-application">La presentación de arriba</a> explica qué más supone, y
         <a href="/docs/share/">compartir una observación</a> tiene el ejemplo completo, para probarlo y copiarlo.`,
      it: `${tag === "rr0-sighting-editor" ? "" : `<code>sighting.json</code> è un <a href="/docs/format/">file di avvistamento</a>. `}Oppure, dopo <code>npm install @rr0/ufoathome</code>: <code>import "@rr0/ufoathome/${this.doc.subpath}"</code>.
         Il bundle pesa ${this.doc.size.it} compresso con gzip e registra il tag da sé — nient'altro da chiamare.
         <a href="/docs/format/components/#putting-one-in-your-application">La presentazione sopra</a> dice cos'altro comporta, e
         <a href="/docs/share/">condividere un'osservazione</a> ha l'esempio completo, da provare e da copiare.`
    }
    return `
<section class="band">
  <div class="wrap prose-wide">
    <h2>${heading[language]}</h2>
    <pre><code>&lt;script type="module" src="https://ufoathome.org/lib/${tag}.mjs"&gt;&lt;/script&gt;
&lt;${tag}${tag === "rr0-sighting-editor" ? "" : ' src="sighting.json"'}&gt;&lt;/${tag}&gt;</code></pre>
    <p>${prose[language]}</p>
  </div>
</section>
`
  }
}

/** The three, in the order they compose one another: each adds to the one before it. */
export const COMPONENT_DOCS: ComponentDoc[] = [
  {
    slug: "docs/components/scene",
    subpath: "scene",
    size: { en: "238 KB", fr: "238 Ko", es: "238 KB", it: "238 KB" },
    events: {
      en: `<div class="table-scroll">
    <table>
      <tr><th>Event</th><th>Fires</th><th>Where to listen</th></tr>
      <tr><td><code>ended</code></td><td>Once, when playback runs off the end without looping. Not on a pause, and not on a scrub to the end</td><td>Anywhere: it bubbles and is <i lang="en">composed</i>, so it crosses out of <code>&lt;rr0-scene&gt;</code> and <code>&lt;rr0-sighting&gt;</code> and reaches the element you put on the page. This is how you play several recordings in turn</td></tr>
      <tr><td><code>timedisplaychange</code></td><td>When the counters switch between clock time and elapsed time</td><td>Anywhere, same as above</td></tr>
      <tr><td><code>timeupdate</code></td><td>Every playback tick and every seek, with <code>detail.time</code></td><td>On this element only. It neither bubbles nor is composed, so a page holding an <code>&lt;rr0-scene&gt;</code> has to reach its <code>ufoElement</code> — it is meant for the elements that contain this one</td></tr>
    </table>
    </div>`,
      fr: `<div class="table-scroll">
    <table>
      <tr><th>Événement</th><th>Quand</th><th>Où l'écouter</th></tr>
      <tr><td><code>ended</code></td><td>Une fois, quand la lecture atteint la fin sans boucler. Ni à la pause, ni à un déplacement manuel jusqu'à la fin</td><td>N'importe où : il est <i lang="en">bubbling</i> et <i lang="en">composed</i>, donc il sort de <code>&lt;rr0-scene&gt;</code> et de <code>&lt;rr0-sighting&gt;</code> et atteint l'élément que vous avez posé sur la page. C'est ainsi qu'on enchaîne plusieurs enregistrements</td></tr>
      <tr><td><code>timedisplaychange</code></td><td>Quand les compteurs basculent entre heure et temps écoulé</td><td>N'importe où, comme ci-dessus</td></tr>
      <tr><td><code>timeupdate</code></td><td>À chaque image de lecture et à chaque déplacement, avec <code>detail.time</code></td><td>Sur cet élément seulement. Il n'est ni <i lang="en">bubbling</i> ni <i lang="en">composed</i> : une page qui tient un <code>&lt;rr0-scene&gt;</code> doit passer par son <code>ufoElement</code> — il est destiné aux éléments qui contiennent celui-ci</td></tr>
    </table>
    </div>`,
      es: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Cuándo</th><th>Dónde escucharlo</th></tr>
      <tr><td><code>ended</code></td><td>Una vez, cuando la reproducción llega al final sin repetirse en bucle. No al pausar, ni al arrastrar hasta el final</td><td>En cualquier parte: es <i lang="en">bubbling</i> y <i lang="en">composed</i>, así que sale de <code>&lt;rr0-scene&gt;</code> y de <code>&lt;rr0-sighting&gt;</code> y llega al elemento que pusiste en la página. Así se reproducen varias grabaciones una tras otra</td></tr>
      <tr><td><code>timedisplaychange</code></td><td>Cuando los contadores cambian entre la hora del reloj y el tiempo transcurrido</td><td>En cualquier parte, igual que arriba</td></tr>
      <tr><td><code>timeupdate</code></td><td>En cada paso de la reproducción y en cada salto, con <code>detail.time</code></td><td>Solo en este elemento. No es <i lang="en">bubbling</i> ni <i lang="en">composed</i>, así que una página que contiene un <code>&lt;rr0-scene&gt;</code> tiene que llegar a su <code>ufoElement</code> — está pensado para los elementos que lo contienen</td></tr>
    </table>
    </div>`,
      it: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Quando</th><th>Dove ascoltarlo</th></tr>
      <tr><td><code>ended</code></td><td>Una volta, quando la riproduzione arriva alla fine senza ripartire in loop. Non a una pausa, né trascinando fino alla fine</td><td>Ovunque: è <i lang="en">bubbling</i> e <i lang="en">composed</i>, quindi esce da <code>&lt;rr0-scene&gt;</code> e da <code>&lt;rr0-sighting&gt;</code> e raggiunge l'elemento che hai messo nella pagina. È così che si riproducono più registrazioni una dopo l'altra</td></tr>
      <tr><td><code>timedisplaychange</code></td><td>Quando i contatori passano dall'ora dell'orologio al tempo trascorso, o viceversa</td><td>Ovunque, come sopra</td></tr>
      <tr><td><code>timeupdate</code></td><td>A ogni passo della riproduzione e a ogni salto, con <code>detail.time</code></td><td>Solo su questo elemento. Non è né <i lang="en">bubbling</i> né <i lang="en">composed</i>, quindi una pagina che contiene un <code>&lt;rr0-scene&gt;</code> deve passare dal suo <code>ufoElement</code> — è pensato per gli elementi che lo contengono</td></tr>
    </table>
    </div>`
    },
    tag: "rr0-scene",
    lede: {
      en: "The phenomenon, the sky and the ground",
      fr: "Le phénomène, le ciel et le sol",
      es: "El fenómeno, el cielo y el suelo",
      it: "Il fenomeno, il cielo e il suolo"
    },
    description: {
      en: "What <rr0-scene> draws — the shape in the real sky and horizon — the markup it takes, and every attribute, property and method it answers to.",
      fr: "Ce que <rr0-scene> dessine — la forme dans le vrai ciel et le vrai horizon — le balisage qu'il accepte, et chaque attribut, propriété et méthode auquel il répond.",
      es: "Lo que dibuja <rr0-scene> — la forma en el cielo y el horizonte reales —, el marcado que admite y cada atributo, propiedad y método al que responde.",
      it: "Cosa disegna <rr0-scene> — la forma nel cielo e nell'orizzonte reali — il markup che accetta, e ogni attributo, proprietà e metodo a cui risponde."
    },
    body: {
      en: `
<section class="band">
  <div class="wrap prose-wide">
    <p>The shape a witness drew, standing in the real sky, horizon, weather and ground of the
      recording's own date, hour and place, and hidden by whatever stood in front of it — with the
      playback controls under it. This is the element the two others build on.</p>
    <pre><code>&lt;rr0-scene src="sighting.json"&gt;&lt;/rr0-scene&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Member</th><th>Kind</th><th>What it does</th></tr>
      <tr><td><code>src</code></td><td>attribute</td><td>URL of a recording, fetched on connect and whenever it changes</td></tr>
      <tr><td><code>sightingData</code></td><td>property</td><td>The recording as a plain object (see <a href="/docs/format/">the format</a>) — read it back after editing, or set it instead of using <code>src</code></td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>method (async)</td><td>What the attribute triggers internally. Await it when you need the recording to be IN before doing anything else</td></tr>
      <tr><td><code>ufoElement</code></td><td>property (read)</td><td>The playback layer it composes — the timeline, the controls, the canvas the pointer works on — and through it every playback member below</td></tr>
      <tr><td><code>sceneRenderer</code></td><td>property (read)</td><td>The 3D renderer, for what nothing else exposes</td></tr>
      <tr><td><code>show-compass</code></td><td>attribute</td><td>N/NE/E/… labels around the horizon. Off by default: useful while authoring a heading, noise while watching</td></tr>
      <tr><td><code>star-catalog-src</code> / <code>deep-star-catalog-src</code></td><td>attribute</td><td>Where to fetch the star catalogue from, when you host your own copy rather than the one beside the bundle: the base tier (to magnitude 7.5, fetched by every scene) and the deep tier (7.5 to 9, fetched only by a recording whose instrument reaches past 7.5)</td></tr>
      <tr><td><code>max-pixel-ratio</code></td><td>attribute</td><td>The most device pixels per CSS pixel the scene may draw at; the display's own, up to 2, when absent. The scene lowers it by itself while frames are late</td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attribute</td><td>Passed straight down to the playback layer below — write them on whichever tag your page actually contains</td></tr>
    </table>
    </div>
    <p>Hovering it names what is under the pointer — a star with its magnitude and height, a planet,
      a comet, a building, another witness — and says nothing where the ground hides what you are
      pointing at.</p>
    <p>The <q>©</q> button in its corner lists the credits of what it shows — the imagery under the
      ground and on the map, the models, the pictures of the place, the sounds. Inside
      <code>&lt;rr0-sighting&gt;</code> the button is hidden: they are in its <q>i</q> panel.</p>

    <h2>Playback, on <code>ufoElement</code></h2>
    <p>Everything about replaying the recording lives one property down, on the playback layer —
      <code>scene.ufoElement.play()</code> — the same layer the two other components reach through
      their own <code>scene</code>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Member</th><th>Kind</th><th>What it does</th></tr>
      <tr><td><code>src</code></td><td>attribute</td><td>URL of a recording, fetched on connect and whenever it changes</td></tr>
      <tr><td><code>sightingData</code></td><td>property</td><td>The recording as a plain object (see <a href="/docs/format/">the format</a>) — read it back after editing, or set it instead of using <code>src</code></td></tr>
      <tr><td><code>sighting</code></td><td>property (read)</td><td>The live model: real-world time and place plus the recording's timeline</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>method (async)</td><td>What the attribute triggers internally. Await it when you need the recording to be IN before doing anything else — playing before it resolves finds a zero-length timeline</td></tr>
      <tr><td><code>play()</code> / <code>pause()</code></td><td>method</td><td>Say which state you want, rather than flipping the current one</td></tr>
      <tr><td><code>togglePlayPause()</code></td><td>method</td><td>What the button, the click and the space bar do</td></tr>
      <tr><td><code>toggleInspection()</code></td><td>method</td><td>What the magnifying glass does: pauses and lets the reader look round from the witness's place (drag to turn, wheel or pinch to magnify, heading, horizon and field said over the scene, Shift held to see what a device's exposure burns out), or goes back to the witness's own look, as Escape and playing do. Nothing of it is written in the recording. Offered by <code>&lt;rr0-scene&gt;</code>, which has a scene to look round, and never in an editor</td></tr>
      <tr><td><code>playbackState</code></td><td>property (read)</td><td><code>"stopped"</code>, <code>"playing"</code> or <code>"paused"</code></td></tr>
      <tr><td><code>currentTime</code></td><td>property</td><td>The playhead, in the timeline's own units — <em>not</em> real milliseconds, see <code>positionLabel</code></td></tr>
      <tr><td><code>seekableDuration</code></td><td>property (read)</td><td>The range <code>currentTime</code> can take</td></tr>
      <tr><td><code>autoReplayEnabled</code></td><td>property</td><td>Looping, off by default: a replay plays once, then fires <code>ended</code>. Turn it <strong>on</strong> for a loop</td></tr>
      <tr><td><code>positionLabel</code> / <code>durationLabel</code></td><td>property (read)</td><td>The position and length already formatted by the element: clock time when the sighting states a date and its length is known, elapsed time otherwise. Clicking either counter under the bar (or Enter on it) switches between the two, and fires <code>timedisplaychange</code></td></tr>
      <tr><td><code>refresh()</code></td><td>method</td><td>Re-reads the duration and repaints — call it after mutating <code>sighting.timeline</code> from outside</td></tr>
      <tr><td><code>canvasElement</code> / <code>renderer</code></td><td>property (read)</td><td>The <code>&lt;canvas&gt;</code>, and the renderer painting on it</td></tr>
      <tr><td><code>enableClickToPlay</code></td><td>property</td><td>Whether a click toggles playback and a double-click toggles fullscreen (both, or neither). The double-click also puts playback back as it was before its first click. Set false where the canvas is yours for something else</td></tr>
      <tr><td><code>fullscreenTarget</code></td><td>property</td><td>Which element the fullscreen button expands. <code>&lt;rr0-scene&gt;</code> sets it to its own stage, so the sky goes fullscreen and not just the overlay. Where the browser offers no fullscreen (an iPhone, an iframe without <code>allow="fullscreen"</code>), the element fills the window instead, and Escape leaves it all the same</td></tr>
      <tr><td><code>show-observer-map</code></td><td>attribute</td><td>Whether the map of where the witness stood starts open: present opens it, <code>"false"</code> keeps it closed. Absent, the recording decides: its own <code>observerMap</code> when it states one, else open when the witness went somewhere (a walk across a field, a drive, a flight), closed when they stayed where they were. A map opened automatically for a journey closes when the witness stops at the destination and returns on rewind. You can always open or close it yourself if the recording gives a location</td></tr>
      <tr><td><code>toggleObserverMap()</code></td><td>method</td><td>What that button does. On the map itself the wheel zooms around the pointer, and its own buttons zoom and go back to the whole path. Its edges resize it, and a double click lays it over the whole picture, then puts it back. A drag moves the map elsewhere over the picture; while inspecting, in the editor or over the whole picture, it moves the ground instead. A click on a mark turns the view to it, or goes to its moment, only while inspecting and in the editor. In a case, a click on a witness, there or in the picture, offers their interpretation and their account; in the picture, so does a right click or a finger held on them. A right click on the map, or a finger held on it, offers to hide it. Zoomed in, it recentres on the witness whenever they reach its edge, so that they never leave it; while inspecting, it stays where it was put</td></tr>
      <tr><td><code>observerPlacing</code></td><td>property</td><td>Whether a click on bare ground of the map fires <code>observerplace</code> with <code>{ lat, lng }</code> — off by default, since where the witness stood is the recording's to say. The editor turns it on and writes the position at the playhead</td></tr>
      <tr><td><code>hide-milestones</code></td><td>attribute</td><td>Take the account's named moments off — the ticks along the bar, the caption naming the one being played, and the lettered points on the map. They are on wherever a recording names any, so this is the only way to say otherwise</td></tr>
      <tr><td><code>toggleMilestones()</code></td><td>method</td><td>What that button does</td></tr>
    </table>
    </div>
    <p>The named moments and the map are the only two things this element shows or hides by default
      (the moments shown, the map hidden), and the difference is deliberate. A recording's named moments are its own words about itself, so
      they show wherever they exist; the map costs tile requests to a third party the first time it
      opens, which is not a page's to spend on a reader's behalf without saying so. Either way the
      reader keeps both buttons, beside the fullscreen one — a page setting a default is not a page
      forbidding the opposite.</p>
    <h3 id="playback-controls">Playback controls and keyboard shortcuts</h3>
    <p>Hover over the picture to show the controls. In fullscreen, they fade after 3 seconds
      without mouse movement, even when paused. Move the mouse or press a key to bring them back.
      They stay visible while you drag a slider, use a menu or navigate the controls with the keyboard.</p>
    <p>Press <kbd>U</kbd> to hide the controls on the picture, including the map. Moving the mouse leaves them hidden.
      Press <kbd>U</kbd> again to bring them back and resume automatic hiding. The map returns only if it was open.</p>
    <p>The current milestone caption stays visible. It moves to the bottom of the picture when the playback bar
      disappears, whether automatically or with <kbd>U</kbd>, and moves back up when the bar returns.</p>
    <p>When the player or editor has focus, <kbd>F</kbd> toggles fullscreen, <kbd>K</kbd> plays or pauses
      and <kbd>M</kbd> mutes or restores sound. These shortcuts leave text fields and menus alone.
      <kbd>Space</kbd> also plays or pauses on the picture or time bar. On the player's time bar,
      <kbd>←</kbd> goes back 5 s and <kbd>→</kbd> goes forward 5 s.
      Playing or pausing, from a key, the button or a
      click on the picture, shows its sign for a moment in the middle of the picture.</p>
    <h3 id="vision-optics">Peripheral vision and lens sharpness</h3>
    <p>For a visual observation, fine details and small colour differences soften with angular distance from the witness's
      recorded gaze. A faint star may be easier to see just off centre at night. This approximation also applies through binoculars
      or a telescope. The <strong>objective view</strong> is only active during inspection or while paused in the editor.
      Playback in the editor restores the witness’s vision. Cameras keep their own optics.</p>
    <p>For lenses with a profile, sharpness falls towards the edges of the frame, including in the objective view. The amount
      is estimated from the lens, zoom setting and aperture. A camera body alone gives no basis for adding this effect.</p>
    <p><strong>How to read the simulation.</strong> At 48° from the line of sight the model gives a resolution of
      25 arcminutes. This extrapolates from <a href="${visionSources.resolution}">resolution experiments</a>.
      A witness may still <a href="${visionSources.stars}">detect a faint point</a> without being able to distinguish
      its shape or <a href="${visionSources.colour}">fine colour differences</a>.</p>
    <p><a href="${visionSources.optics}">Canon’s lens charts</a> show how contrast varies across the frame.
      UfoAtHome estimates the extra blur at the corners. The profiles have no individual lens calibration.
      <a href="${visionSources.model}">Calculations, lens profiles and sources</a></p>
    <p id="inspecting">To look further than the witness's own look, the <strong>magnifier</strong> among the controls pauses the
      reconstruction and enters an inspection, from the witness's place: a drag turns the view in any direction, the wheel, a pinch or the
      <kbd>+</kbd> and <kbd>−</kbd> keys zoom around the point under the pointer, in to one degree of field, and out
      beyond the field the witness was looking at. The heading, the horizon
      with its tilt and the field are said over the picture, and a click no longer plays. For a recording made with a camera or a phone,
      holding <kbd>Shift</kbd> shows the picture without what the device's exposure burns out: the brightest thing in the frame (a lamp, the
      Moon's disc) then just reaches white, which shows a phase of the Moon or the shape of a light the device's glare hid. <kbd>Esc</kbd>,
      the magnifier again or Play bring back the witness's own look. Nothing of it is written in the recording: the phenomenon as drawn
      keeps the direction and the angular size the account gives it. The magnifier is offered once the reconstruction has started, where
      there is a scene to look round, and never in the editor, which turns and zooms its own view.</p>
    <h3 id="viewing">Projection and apparent size</h3>
    <p>For a naked-eye observation, the player projects directions in the sky onto a flat picture. The default view
      keeps the horizon level and limits stretching near the edges. At a vertical field of 100° on a 16∶9 display,
      looking up by 50° puts the horizon along the bottom edge. Hills and buildings still follow the terrain.
      As you look towards the zenith, the projection gradually changes so that a small disc stays round
      even at the edge of the picture.</p>
    <p>Looking straight ahead at the horizon, with a 60° field over 720 pixels, one degree spans 12 pixels
      along the central vertical. The scale varies elsewhere.
      Compare objects by their angular dimensions in the recording. Zooming changes their size on screen.</p>
    <p>The <strong>Display</strong> button turns on a
      <strong>Real-scale view</strong>, where one degree of the witness's sky takes up one degree of your own view. Say there whether your
      <strong>screen</strong> is flat or curved, and its <strong>width as you see it</strong>, in degrees (10° to 150°, 50° until you say),
      measured from where you sit: a flat screen seen from as far away as it is wide covers about 53°. A flat screen is then drawn in a plain
      rectilinear projection, where straight lines stay straight, exact for an eye in front of its middle. A curved one is drawn in a
      cylindrical projection, following the angle the head turns across and straight from bottom to top, exact seen from its centre of
      curvature, so the angle to give is the one the screen is seen under from there. In fullscreen that angle is the whole screen's; in a
      page the player takes only its own share of it, so a smaller player shows a narrower slice of sky at the same scale. The setting is
      kept in your browser, for every player of every page, like the units. It applies to a naked-eye sighting only: one recorded with a
      camera or a phone keeps the frame and projection that device recorded, and the option is greyed out there. It is a way of showing
      the scene, and nothing of it is written in the recording.</p>
  </div>
</section>
`,
      fr: `
<section class="band">
  <div class="wrap prose-wide">
    <p>La forme dessinée par un témoin, placée dans le ciel, l'horizon, la météo et le sol réels de
      la date, de l'heure et du lieu de l'enregistrement, et masquée par ce qui se trouvait devant
      elle, avec les commandes de lecture en dessous. C'est l'élément sur lequel les deux autres se construisent.</p>
    <pre><code>&lt;rr0-scene src="sighting.json"&gt;&lt;/rr0-scene&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Membre</th><th>Nature</th><th>Rôle</th></tr>
      <tr><td><code>src</code></td><td>attribut</td><td>URL d'un enregistrement, chargée à la connexion et à chaque changement</td></tr>
      <tr><td><code>sightingData</code></td><td>propriété</td><td>L'enregistrement comme objet simple (voir <a href="/docs/format/">le format</a>) — à relire après modification, ou à poser au lieu d'utiliser <code>src</code></td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>méthode (async)</td><td>Ce que déclenche l'attribut. À attendre quand l'enregistrement doit être arrivé avant toute autre chose</td></tr>
      <tr><td><code>ufoElement</code></td><td>propriété (lecture)</td><td>La couche de lecture qu'il contient (la chronologie, les commandes, le canevas du pointeur) et, par elle, tous les membres de lecture décrits plus bas</td></tr>
      <tr><td><code>sceneRenderer</code></td><td>propriété (lecture)</td><td>Le moteur de rendu 3D, pour ce que rien d'autre n'expose</td></tr>
      <tr><td><code>show-compass</code></td><td>attribut</td><td>Les repères N/NE/E/… sur l'horizon. Désactivé par défaut : utile pour régler une direction pendant la saisie, gênant pour qui regarde</td></tr>
      <tr><td><code>star-catalog-src</code> / <code>deep-star-catalog-src</code></td><td>attribut</td><td>D'où charger le catalogue d'étoiles, quand vous en hébergez votre propre copie plutôt que celle posée à côté du bundle : le niveau de base (jusqu'à la magnitude 7,5, chargé par toute scène) et le niveau profond (de 7,5 à 9, chargé seulement par un enregistrement dont l'instrument va au-delà de 7,5)</td></tr>
      <tr><td><code>max-pixel-ratio</code></td><td>attribut</td><td>Le nombre maximal de pixels de l'écran par pixel CSS auquel la scène peut dessiner ; celui de l'écran, jusqu'à 2, s'il est absent. La scène le baisse d'elle-même tant que ses images sont en retard</td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attribut</td><td>Transmis tels quels à la couche de lecture ci-dessous — à écrire sur la balise que votre page contient réellement</td></tr>
    </table>
    </div>
    <p>Le survol nomme ce qui est sous le curseur — une étoile avec sa magnitude et sa hauteur, une
      planète, une comète, un bâtiment, un autre témoin — et ne dit rien là où le sol cache ce que
      vous pointez.</p>
    <p>Le bouton <q>©</q> dans son coin liste les crédits de ce qu'il montre — l'imagerie du sol et
      de la carte, les modèles, les photos du lieu, les sons. Dans <code>&lt;rr0-sighting&gt;</code>,
      ce bouton est masqué : les crédits figurent alors dans son panneau <q>i</q>.</p>

    <h2>La lecture, sur <code>ufoElement</code></h2>
    <p>Tout ce qui sert à rejouer l'enregistrement se trouve un niveau plus bas, sur la couche de
      lecture (<code>scene.ufoElement.play()</code>) : la même couche que les deux autres composants
      atteignent par leur propre propriété <code>scene</code>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Membre</th><th>Nature</th><th>Rôle</th></tr>
      <tr><td><code>src</code></td><td>attribut</td><td>URL d'un enregistrement, chargée à la connexion et à chaque changement</td></tr>
      <tr><td><code>sightingData</code></td><td>propriété</td><td>L'enregistrement comme objet simple (voir <a href="/docs/format/">le format</a>) — à relire après modification, ou à poser au lieu d'utiliser <code>src</code></td></tr>
      <tr><td><code>sighting</code></td><td>propriété (lecture)</td><td>Le modèle vivant : date et lieu réels, plus la chronologie de l'enregistrement</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>méthode (async)</td><td>Ce que déclenche l'attribut. À attendre quand l'enregistrement doit être arrivé avant toute autre chose : lancer la lecture avant que la promesse soit résolue tombe sur une chronologie vide</td></tr>
      <tr><td><code>play()</code> / <code>pause()</code></td><td>méthode</td><td>Dire quel état on veut, plutôt que basculer l'état courant</td></tr>
      <tr><td><code>togglePlayPause()</code></td><td>méthode</td><td>Ce que font le bouton et le clic</td></tr>
      <tr><td><code>toggleInspection()</code></td><td>méthode</td><td>Ce que fait la loupe : met en pause et laisse le lecteur regarder autour de lui depuis la place du témoin (glisser pour tourner, molette ou pincement pour grossir, orientation, horizon et champ indiqués sur la scène, Maj maintenue pour voir ce que l'exposition d'un appareil brûle), ou revient au regard du témoin, comme Échap et la lecture. Rien n'en est écrit dans l'enregistrement. Offert par <code>&lt;rr0-scene&gt;</code>, qui a une scène à parcourir, et jamais dans un éditeur</td></tr>
      <tr><td><code>playbackState</code></td><td>propriété (lecture)</td><td><code>"stopped"</code>, <code>"playing"</code> ou <code>"paused"</code></td></tr>
      <tr><td><code>currentTime</code></td><td>propriété</td><td>La tête de lecture, dans les unités de la chronologie — <em>pas</em> des millisecondes réelles, voir <code>positionLabel</code></td></tr>
      <tr><td><code>seekableDuration</code></td><td>propriété (lecture)</td><td>L'étendue que <code>currentTime</code> peut prendre</td></tr>
      <tr><td><code>autoReplayEnabled</code></td><td>propriété</td><td>La lecture en boucle, désactivée par défaut : une lecture se joue une fois puis émet <code>ended</code>. À mettre à <strong>true</strong> pour boucler</td></tr>
      <tr><td><code>positionLabel</code> / <code>durationLabel</code></td><td>propriété (lecture)</td><td>Position et durée déjà mises en forme : l'heure quand l'observation énonce une date et que sa durée est connue, le temps écoulé sinon. Un clic sur l'un des compteurs sous la barre (ou Entrée) bascule de l'un à l'autre, et émet <code>timedisplaychange</code></td></tr>
      <tr><td><code>refresh()</code></td><td>méthode</td><td>Relit la durée et repeint — à appeler après avoir modifié <code>sighting.timeline</code> de l'extérieur</td></tr>
      <tr><td><code>canvasElement</code> / <code>renderer</code></td><td>propriété (lecture)</td><td>Le <code>&lt;canvas&gt;</code>, et ce qui peint dessus</td></tr>
      <tr><td><code>enableClickToPlay</code></td><td>propriété</td><td>Si un clic bascule la lecture et un double-clic le plein écran (les deux, ou aucun). Le double-clic remet aussi la lecture dans l'état où elle était avant son premier clic. À mettre à false là où le canevas vous sert à autre chose</td></tr>
      <tr><td><code>fullscreenTarget</code></td><td>propriété</td><td>Quel élément le bouton plein écran agrandit. <code>&lt;rr0-scene&gt;</code> y met sa propre scène, pour que ce soit le ciel qui s'agrandisse et non la seule surcouche. Là où le navigateur n'offre pas de plein écran (un iPhone, une iframe sans <code>allow="fullscreen"</code>), l'élément remplit la fenêtre à la place, et Échap en sort de même</td></tr>
      <tr><td><code>show-observer-map</code></td><td>attribut</td><td>Si la carte de l'endroit où se tenait le témoin est ouverte au départ : présent, l'attribut l'ouvre, <code>"false"</code> la garde fermée. Absent, l'enregistrement décide : son propre <code>observerMap</code> s'il en énonce un, sinon ouverte quand le témoin s'est déplacé (une marche à travers champ, un trajet en voiture, un vol), fermée quand il est resté sur place. Une carte ouverte automatiquement pour un trajet se ferme à l’arrivée du témoin et réapparaît si on revient en arrière. On peut toujours l’ouvrir ou la fermer soi-même si l’enregistrement indique un lieu</td></tr>
      <tr><td><code>toggleObserverMap()</code></td><td>méthode</td><td>Ce que fait ce bouton. Sur la carte elle-même, la molette zoome autour du pointeur, et ses propres boutons zooment et reviennent au trajet entier. Ses bords la redimensionnent, et un double clic l'étend à toute l'image, puis la remet en place. Un glisser déplace la carte ailleurs sur l'image ; en inspection, dans l'éditeur ou sur toute l'image, il déplace le terrain. Un clic sur un repère tourne la vue vers lui, ou va à son moment, en inspection et dans l'éditeur seulement. Dans un dossier, un clic sur un témoin, là ou dans l'image, propose son interprétation et son témoignage ; dans l'image, un clic droit ou un doigt tenu sur lui aussi. Un clic droit sur la carte, ou un doigt tenu dessus, propose de la masquer. Zoomée, elle se recentre sur le témoin dès qu'il en atteint le bord, pour qu'il n'en sorte jamais ; en inspection, elle reste où on l'a mise</td></tr>
      <tr><td><code>observerPlacing</code></td><td>propriété</td><td>Si un clic sur le sol de la carte émet <code>observerplace</code> avec <code>{ lat, lng }</code> — désactivé par défaut, car où se tenait le témoin, c'est à l'enregistrement de le dire. L'éditeur l'active et écrit la position à la tête de lecture</td></tr>
      <tr><td><code>hide-milestones</code></td><td>attribut</td><td>Retirer les moments nommés du récit — les repères sur la barre, la légende qui nomme celui qu'on joue, et les points lettrés sur la carte. Ils sont là partout où un enregistrement en nomme, donc c'est la seule façon de dire le contraire</td></tr>
      <tr><td><code>toggleMilestones()</code></td><td>méthode</td><td>Ce que fait ce bouton</td></tr>
    </table>
    </div>
    <p>Les moments nommés et la carte sont les deux seules choses que cet élément affiche ou masque
      par défaut (les moments affichés, la carte masquée), et cette différence est voulue. Les
      moments nommés d'un enregistrement sont ses propres mots sur lui-même : ils s'affichent
      partout où ils existent. La carte, elle, demande ses tuiles à un service tiers dès sa première
      ouverture, et ce n'est pas à une page d'engager ces requêtes au nom d'un visiteur sans le lui
      dire. Dans les deux cas le visiteur garde les deux boutons, à côté de celui du plein écran :
      qu'une page choisisse l'état de départ ne l'empêche pas de passer à l'autre.</p>
    <h3 id="playback-controls">Commandes de lecture et raccourcis clavier</h3>
    <p>Survolez l'image pour afficher les commandes. En plein écran, elles s'effacent après 3 secondes
      sans mouvement de la souris, même en pause. Bougez la souris ou appuyez sur une touche pour les retrouver.
      Elles restent visibles pendant un glissement, quand un menu est ouvert ou quand vous parcourez les commandes au clavier.</p>
    <p>Appuyez sur <kbd>U</kbd> pour masquer les commandes sur l’image, carte comprise. Elles restent masquées même si vous bougez la souris.
      Appuyez de nouveau sur <kbd>U</kbd> pour les retrouver et rétablir le masquage automatique. La carte revient si elle était ouverte.</p>
    <p>La légende du moment repère reste visible. Elle descend au bas de l’image quand la barre de lecture
      disparaît, automatiquement ou avec <kbd>U</kbd>, et remonte quand la barre réapparaît.</p>
    <p>Quand le lecteur ou l'éditeur a le focus, <kbd>F</kbd> active ou quitte le plein écran,
      <kbd>K</kbd> lance la lecture ou la met en pause et <kbd>M</kbd> coupe ou rétablit le son.
      Ces raccourcis laissent la main aux champs de saisie et aux listes déroulantes.
      Sur l'image ou la barre de temps, <kbd>Espace</kbd> permet aussi de lancer ou de suspendre la lecture.
      Sur la barre de temps du lecteur, <kbd>←</kbd> recule de 5 s et <kbd>→</kbd> avance de 5 s.
      Chaque lancement ou mise en pause, au clavier, au bouton ou d'un clic sur l'image,
      affiche brièvement son symbole au centre de l'image.</p>
    <h3 id="vision-optics">Vision périphérique et piqué des objectifs</h3>
    <p>Lors d'une observation visuelle, les détails fins et les petites différences de couleur s'estompent à mesure qu'on s'écarte
      de la direction du regard indiquée dans le récit. La nuit, une étoile faible peut être plus visible juste à côté du point fixé.
      Cette simulation approximative vaut aussi pour les jumelles et les télescopes. La <strong>vue objective</strong> suspend ces effets
      uniquement en inspection ou dans l’éditeur à l’arrêt ou en pause. La lecture dans l’éditeur rétablit la vision du témoin.
      Les appareils de prise de vue conservent leur propre optique.</p>
    <p>Pour les objectifs dotés d’un profil, le piqué diminue vers les bords de l’image, même en vue objective. Cette perte
      est estimée selon l’objectif, la focale et l’ouverture. Si seul le boîtier est connu, cet effet reste désactivé.</p>
    <p><strong>Comment interpréter l’image ?</strong> À 48° de la direction du regard, le modèle donne un angle minimal
      de résolution de 25 minutes d’arc. Cette valeur est une extrapolation des <a href="${visionSources.resolution}">travaux
      de Latham et Whitaker</a>. On peut encore <a href="${visionSources.stars}">détecter une étoile peu lumineuse</a>
      sans distinguer sa forme ou de <a href="${visionSources.colour}">fines nuances de couleur</a>.</p>
    <p>Les <a href="${visionSources.optics}">courbes de Canon</a> montrent comment le contraste varie du centre aux bords.
      UfoAtHome estime le flou supplémentaire dans les coins. Les profils n’ont pas été étalonnés sur chaque objectif.
      <a href="${visionSources.model}" hreflang="en">Calculs, profils optiques et sources (en anglais)</a></p>
    <p id="inspecting">Pour regarder au-delà du regard du témoin, la <strong>loupe</strong>, parmi les commandes, met la reconstitution
      en pause et ouvre une inspection depuis la place du témoin : un glissé tourne la vue dans toutes les directions, la molette, un
      pincement ou les touches <kbd>+</kbd> et <kbd>−</kbd> zooment autour du point sous le pointeur, jusqu'à un degré de champ, et
      dézooment au-delà du champ que regardait le témoin. L'orientation,
      l'horizon avec son inclinaison et le champ sont affichés sur l'image, et un clic ne relance plus la lecture. Pour un enregistrement fait
      avec un appareil photo ou un téléphone, <kbd>Maj</kbd> maintenue montre l'image sans ce que l'exposition de l'appareil brûle : le plus
      brillant du cadre (une lampe, le disque de la Lune) arrive alors juste au blanc, ce qui montre une phase de la Lune ou la forme d'une
      lumière que l'éblouissement de l'appareil cachait. <kbd>Échap</kbd>, la loupe ou Lecture rendent le regard du témoin. Rien n'en est
      écrit dans l'enregistrement : le phénomène dessiné garde la direction et la taille angulaire que lui donne le compte rendu. La loupe
      est proposée une fois la reconstitution démarrée, là où il y a une scène à parcourir, et jamais dans l'éditeur, qui tourne et zoome
      sa propre vue.</p>
    <h3 id="viewing">Projection et taille apparente</h3>
    <p>Pour une observation à l’œil nu, le lecteur projette les directions du ciel sur une image plane.
      La vue par défaut garde l’horizon horizontal et limite l’étirement des objets en bordure.
      Sur un écran 16/9, avec un champ vertical de 100° et le regard relevé de 50°, l’horizon se place au bas
      de l’image. Le relief et les bâtiments conservent leur silhouette. À mesure que le regard s’élève
      vers le zénith, la projection change pour qu’un petit disque reste rond même au bord de l’image.</p>
    <p>Le regard à l’horizon, avec un champ vertical de 60° sur 720 pixels de haut, un degré occupe 12 pixels
      sur la verticale centrale.
      Ailleurs, l’échelle varie. Pour comparer deux objets, utilisez leurs dimensions angulaires dans l’enregistrement.
      Le zoom modifie leur taille à l’écran.</p>
    <p>Le bouton <strong>Affichage</strong> active une <strong>Vue à
      l'échelle réelle</strong>, où un degré du ciel du témoin occupe un degré de votre propre vue. Indiquez-y si votre <strong>écran</strong>
      est plat ou incurvé, et sa <strong>largeur vue d'où vous êtes</strong>, en degrés (de 10° à 150°, 50° tant que vous ne l'avez pas dit) :
      un écran plat vu d'aussi loin qu'il est large fait environ 53°. Un écran plat est alors dessiné en projection rectilinéaire, où les
      lignes droites restent droites, juste pour un œil placé face à son milieu. Un écran incurvé est dessiné en projection cylindrique, qui
      suit l'angle dont la tête tourne en largeur et reste droite de bas en haut, juste vue de son centre de courbure : l'angle à donner est
      celui sous lequel on voit l'écran de là. En plein écran, cet angle est celui de tout l'écran ; dans une page, le lecteur n'en prend
      que sa part, et un lecteur plus petit montre donc une tranche de ciel plus étroite à la même échelle. Le réglage est gardé dans votre
      navigateur, pour tous les lecteurs de toutes les pages, comme les unités. Il ne vaut que pour une observation à l'œil nu : une
      observation enregistrée avec un appareil photo ou un téléphone garde le cadre et la projection de cet appareil, et l'option y est
      grisée. C'est une manière de montrer la scène, et rien n'en est écrit dans l'enregistrement.</p>
  </div>
</section>
`,
      es: `
<section class="band">
  <div class="wrap prose-wide">
    <p>La forma que dibujó un testigo, situada en el cielo, el horizonte, el tiempo meteorológico y el suelo
      reales de la fecha, la hora y el lugar de la grabación, y oculta por lo que hubiera delante —
      con los controles de reproducción debajo. Es el elemento sobre el que se construyen los otros dos.</p>
    <pre><code>&lt;rr0-scene src="sighting.json"&gt;&lt;/rr0-scene&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Miembro</th><th>Tipo</th><th>Qué hace</th></tr>
      <tr><td><code>src</code></td><td>atributo</td><td>URL de una grabación, cargada al conectarse y cada vez que cambia</td></tr>
      <tr><td><code>sightingData</code></td><td>propiedad</td><td>La grabación como objeto simple (véase <a href="/docs/format/">el formato</a>) — para leerla de nuevo tras editarla, o para asignarla en lugar de usar <code>src</code></td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>método (async)</td><td>Lo que el atributo desencadena internamente. Espéralo cuando necesites que la grabación esté YA cargada antes de hacer cualquier otra cosa</td></tr>
      <tr><td><code>ufoElement</code></td><td>propiedad (lectura)</td><td>La capa de reproducción que compone — la línea de tiempo, los controles, el lienzo sobre el que actúa el puntero — y, a través de ella, todos los miembros de reproducción de más abajo</td></tr>
      <tr><td><code>sceneRenderer</code></td><td>propiedad (lectura)</td><td>El motor de renderizado 3D, para lo que nada más expone</td></tr>
      <tr><td><code>show-compass</code></td><td>atributo</td><td>Las etiquetas N/NE/E/… alrededor del horizonte. Desactivado por defecto: útil al fijar un rumbo, ruido al mirar</td></tr>
      <tr><td><code>star-catalog-src</code> / <code>deep-star-catalog-src</code></td><td>atributo</td><td>De dónde cargar el catálogo de estrellas, cuando alojas tu propia copia en lugar de la que acompaña al bundle: el nivel básico (hasta la magnitud 7,5, cargado por toda escena) y el nivel profundo (de 7,5 a 9, cargado solo por una grabación cuyo instrumento llega más allá de 7,5)</td></tr>
      <tr><td><code>max-pixel-ratio</code></td><td>atributo</td><td>El máximo de píxeles de la pantalla por píxel CSS con que la escena puede dibujar; el de la propia pantalla, hasta 2, si falta. La escena lo reduce por sí misma mientras las imágenes llegan tarde</td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>atributo</td><td>Se transmiten tal cual a la capa de reproducción de debajo — escríbelos en la etiqueta que tu página contenga realmente</td></tr>
    </table>
    </div>
    <p>Al pasar el puntero por encima, nombra lo que hay debajo — una estrella con su magnitud y su altura, un planeta,
      un cometa, un edificio, otro testigo — y no dice nada donde el suelo oculta lo que
      señalas.</p>
    <p>El botón <q>©</q> de su esquina enumera los créditos de lo que muestra — las imágenes del
      suelo y del mapa, los modelos, las fotos del lugar, los sonidos. Dentro de
      <code>&lt;rr0-sighting&gt;</code> el botón está oculto: están en su panel <q>i</q>.</p>

    <h2>La reproducción, en <code>ufoElement</code></h2>
    <p>Todo lo relativo a reproducir la grabación vive una propiedad más abajo, en la capa de reproducción —
      <code>scene.ufoElement.play()</code> —, la misma capa a la que los otros dos componentes llegan a través
      de su propia <code>scene</code>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Miembro</th><th>Tipo</th><th>Qué hace</th></tr>
      <tr><td><code>src</code></td><td>atributo</td><td>URL de una grabación, cargada al conectarse y cada vez que cambia</td></tr>
      <tr><td><code>sightingData</code></td><td>propiedad</td><td>La grabación como objeto simple (véase <a href="/docs/format/">el formato</a>) — para leerla de nuevo tras editarla, o para asignarla en lugar de usar <code>src</code></td></tr>
      <tr><td><code>sighting</code></td><td>propiedad (lectura)</td><td>El modelo vivo: la hora y el lugar reales más la línea de tiempo de la grabación</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>método (async)</td><td>Lo que el atributo desencadena internamente. Espéralo cuando necesites que la grabación esté YA cargada antes de hacer cualquier otra cosa — reproducir antes de que se resuelva encuentra una línea de tiempo de longitud cero</td></tr>
      <tr><td><code>play()</code> / <code>pause()</code></td><td>método</td><td>Dicen qué estado se quiere, en lugar de invertir el actual</td></tr>
      <tr><td><code>togglePlayPause()</code></td><td>método</td><td>Lo que hacen el botón, el clic y la barra espaciadora</td></tr>
      <tr><td><code>toggleInspection()</code></td><td>método</td><td>Lo que hace la lupa: pausa y deja que el lector mire alrededor desde el lugar del testigo (arrastrar para girar, rueda o pellizco para ampliar, rumbo, horizonte y campo indicados sobre la escena, Mayús pulsada para ver lo que quema la exposición de un aparato), o vuelve a la mirada del testigo, como Escape y la reproducción. Nada de ello se escribe en la grabación. Lo ofrece <code>&lt;rr0-scene&gt;</code>, que tiene una escena que recorrer, y nunca un editor</td></tr>
      <tr><td><code>playbackState</code></td><td>propiedad (lectura)</td><td><code>"stopped"</code>, <code>"playing"</code> o <code>"paused"</code></td></tr>
      <tr><td><code>currentTime</code></td><td>propiedad</td><td>El cabezal de reproducción, en las unidades propias de la línea de tiempo — <em>no</em> en milisegundos reales, véase <code>positionLabel</code></td></tr>
      <tr><td><code>seekableDuration</code></td><td>propiedad (lectura)</td><td>El intervalo que puede tomar <code>currentTime</code></td></tr>
      <tr><td><code>autoReplayEnabled</code></td><td>propiedad</td><td>La repetición en bucle, desactivada por defecto: una reproducción se ejecuta una vez y luego emite <code>ended</code>. <strong>Actívala</strong> para un bucle</td></tr>
      <tr><td><code>positionLabel</code> / <code>durationLabel</code></td><td>propiedad (lectura)</td><td>La posición y la duración ya formateadas por el elemento: la hora del reloj cuando la observación indica una fecha y se conoce su duración, el tiempo transcurrido en otro caso. Un clic en cualquiera de los dos contadores bajo la barra (o Intro sobre él) cambia de uno a otro, y emite <code>timedisplaychange</code></td></tr>
      <tr><td><code>refresh()</code></td><td>método</td><td>Vuelve a leer la duración y repinta — llámalo tras modificar <code>sighting.timeline</code> desde fuera</td></tr>
      <tr><td><code>canvasElement</code> / <code>renderer</code></td><td>propiedad (lectura)</td><td>El <code>&lt;canvas&gt;</code>, y el renderizador que pinta en él</td></tr>
      <tr><td><code>enableClickToPlay</code></td><td>propiedad</td><td>Si un clic alterna la reproducción y un doble clic alterna la pantalla completa (ambas cosas, o ninguna). El doble clic también devuelve la reproducción al estado en que estaba antes de su primer clic. Ponlo a false donde el lienzo te sirva para otra cosa</td></tr>
      <tr><td><code>fullscreenTarget</code></td><td>propiedad</td><td>Qué elemento amplía el botón de pantalla completa. <code>&lt;rr0-scene&gt;</code> lo fija en su propio escenario, para que sea el cielo lo que pase a pantalla completa y no solo la capa superpuesta. Donde el navegador no ofrece pantalla completa (un iPhone, un iframe sin <code>allow="fullscreen"</code>), el elemento llena la ventana en su lugar, y Escape sale de ella igualmente</td></tr>
      <tr><td><code>show-observer-map</code></td><td>atributo</td><td>Si el mapa de dónde se encontraba el testigo empieza abierto: presente, lo abre; <code>"false"</code> lo mantiene cerrado. Ausente, decide la grabación: su propio <code>observerMap</code> si lo indica, y si no abierto cuando el testigo se desplazó (un paseo por un campo, un trayecto en coche, un vuelo), cerrado cuando se quedó donde estaba. El mapa abierto automáticamente para un trayecto se cierra al llegar el testigo y reaparece al rebobinar. Siempre se puede abrir o cerrar si la grabación indica un lugar</td></tr>
      <tr><td><code>toggleObserverMap()</code></td><td>método</td><td>Lo que hace ese botón. En el propio mapa, la rueda amplía alrededor del puntero, y sus propios botones amplían y vuelven al trayecto completo. Sus bordes cambian su tamaño, y un doble clic lo extiende a toda la imagen y luego lo devuelve a su sitio. Un arrastre lleva el mapa a otro lugar de la imagen; en inspección, en el editor o sobre toda la imagen, desplaza el terreno. Un clic en una marca gira la vista hacia ella, o va a su momento, solo en inspección y en el editor. En un caso, un clic en un testigo, ahí o en la imagen, ofrece su interpretación y su testimonio; en la imagen, también un clic derecho o un dedo mantenido sobre él. Un clic derecho en el mapa, o un dedo mantenido sobre él, ofrece ocultarlo. Ampliado, se recentra en el testigo cada vez que este llega a su borde, para que nunca salga de él; en inspección, se queda donde se ha puesto</td></tr>
      <tr><td><code>observerPlacing</code></td><td>propiedad</td><td>Si un clic en el suelo despejado del mapa emite <code>observerplace</code> con <code>{ lat, lng }</code> — desactivado por defecto, ya que decir dónde se encontraba el testigo corresponde a la grabación. El editor lo activa y escribe la posición en el cabezal de reproducción</td></tr>
      <tr><td><code>hide-milestones</code></td><td>atributo</td><td>Quita los momentos con nombre del relato — las marcas a lo largo de la barra, el rótulo que nombra el que se está reproduciendo y los puntos con letra del mapa. Aparecen allí donde una grabación nombra alguno, así que esta es la única manera de indicar lo contrario</td></tr>
      <tr><td><code>toggleMilestones()</code></td><td>método</td><td>Lo que hace ese botón</td></tr>
    </table>
    </div>
    <p>Los momentos con nombre y el mapa son las dos únicas cosas que este elemento muestra u oculta por defecto
      (los momentos visibles, el mapa oculto), y la diferencia es deliberada. Los momentos con nombre de una grabación son sus propias palabras sobre sí misma, así que
      se muestran allí donde existen; el mapa cuesta peticiones de teselas a un tercero la primera vez que se
      abre, y no le corresponde a una página gastarlas en nombre de un lector sin decirlo. En ambos casos el
      lector conserva los dos botones, junto al de pantalla completa — que una página fije un valor por defecto no significa que
      prohíba lo contrario.</p>
    <h3 id="playback-controls">Controles de reproducción y atajos de teclado</h3>
    <p>Pase el puntero sobre la imagen para ver los controles. En pantalla completa se ocultan tras 3 segundos
      sin mover el ratón, incluso en pausa. Mueva el ratón o pulse una tecla para volver a verlos.
      Siguen visibles al arrastrar un control, abrir un menú o recorrer los controles con el teclado.</p>
    <p>Pulse <kbd>U</kbd> para ocultar los controles sobre la imagen, incluido el mapa. Permanecen ocultos aunque mueva el ratón.
      Vuelva a pulsar <kbd>U</kbd> para mostrarlos y reactivar la ocultación automática. El mapa vuelve si estaba abierto.</p>
    <p>El rótulo del momento actual sigue visible. Baja al pie de la imagen cuando la barra de reproducción
      se oculta, automáticamente o con <kbd>U</kbd>, y vuelve a subir cuando reaparece la barra.</p>
    <p>Cuando el reproductor o el editor tiene el foco, <kbd>F</kbd> activa o desactiva la pantalla completa,
      <kbd>K</kbd> inicia o pausa la reproducción y <kbd>M</kbd> silencia o restaura el sonido.
      Los atajos no interfieren con los campos de texto ni con las listas desplegables.
      Sobre la imagen o la barra de tiempo, <kbd>Espacio</kbd> también inicia o pausa la reproducción.
      En la barra de tiempo del reproductor, <kbd>←</kbd> retrocede 5 s y <kbd>→</kbd> avanza 5 s.
      Reproducir o pausar, con una tecla, con el botón o con un
      clic en la imagen, muestra su símbolo un instante en el centro de la imagen.</p>
    <h3 id="vision-optics">Visión periférica y nitidez del objetivo</h3>
    <p>En una observación visual, los detalles finos y las pequeñas diferencias de color se atenúan al alejarse de la dirección
      de la mirada indicada en el relato. De noche, una estrella tenue puede verse mejor al mirar un poco a su lado. Esta aproximación
      también se aplica a los prismáticos y telescopios. La <strong>vista objetiva</strong> solo se activa durante la inspección o con la reproducción detenida
      en el editor. Al reproducir la escena en el editor se recupera la visión del testigo. Las cámaras conservan su propia óptica.</p>
    <p>Si el objetivo tiene un perfil, la nitidez disminuye hacia los bordes incluso en la vista objetiva. La pérdida se estima
      según el objetivo, la distancia focal y la apertura. Si solo se conoce el cuerpo de la cámara, el efecto queda desactivado.</p>
    <p><strong>Cómo interpretar la imagen.</strong> A 48° de la dirección de la mirada, el modelo da un ángulo mínimo
      de resolución de 25 minutos de arco. Es una extrapolación de los <a href="${visionSources.resolution}">estudios
      de Latham y Whitaker</a>. Es posible <a href="${visionSources.stars}">detectar un punto tenue en el cielo</a>
      sin distinguir su forma ni los <a href="${visionSources.colour}">matices de color</a>.</p>
    <p>Las <a href="${visionSources.optics}">curvas de Canon</a> muestran cómo varía el contraste del centro a los bordes.
      UfoAtHome estima el desenfoque adicional en las esquinas. Los perfiles carecen de calibración individual.
      <a href="${visionSources.model}" hreflang="en">Cálculos, perfiles ópticos y fuentes (en inglés)</a></p>
    <p id="inspecting">Para mirar más allá de la mirada del testigo, la <strong>lupa</strong>, entre los controles, pausa la reconstrucción
      y abre una inspección desde el lugar del testigo: arrastrar gira la vista en cualquier dirección, la rueda, un pellizco o las teclas
      <kbd>+</kbd> y <kbd>−</kbd> amplían alrededor del punto bajo el puntero, hasta un grado de campo, y
      reducen más allá del campo que miraba el testigo. El rumbo, el horizonte con su
      inclinación y el campo se muestran sobre la imagen, y un clic ya no reproduce. Para una grabación hecha con una cámara o un teléfono,
      mantener <kbd>Mayús</kbd> muestra la imagen sin lo que la exposición del aparato quema: lo más brillante del encuadre (una lámpara, el
      disco de la Luna) llega entonces justo al blanco, lo que muestra una fase de la Luna o la forma de una luz que el deslumbramiento del
      aparato ocultaba. <kbd>Esc</kbd>, la lupa de nuevo o Reproducir devuelven la mirada del testigo. Nada de ello se escribe en la
      grabación: el fenómeno dibujado conserva la dirección y el tamaño angular que le da el relato. La lupa se ofrece una vez iniciada la
      reconstrucción, donde hay una escena que recorrer, y nunca en el editor, que gira y amplía su propia vista.</p>
    <h3 id="viewing">Proyección y tamaño aparente</h3>
    <p>En una observación a simple vista, el reproductor proyecta las direcciones del cielo sobre una imagen plana.
      La vista predeterminada mantiene el horizonte horizontal y limita el estiramiento en los bordes.
      En una pantalla de formato 16/9, con un campo vertical de 100° y la mirada elevada 50°, el horizonte queda
      en el borde inferior. El relieve y los edificios conservan su silueta. Al acercar la mirada al cenit,
      la proyección cambia poco a poco para que un disco pequeño siga siendo redondo incluso en el borde de la imagen.</p>
    <p>Con la mirada en el horizonte, un campo vertical de 60° y 720 píxeles de altura, un grado ocupa
      12 píxeles en la vertical central.
      La escala varía en el resto de la imagen. Para comparar objetos, use sus dimensiones angulares en el registro.
      El zoom modifica su tamaño en pantalla.</p>
    <p>El botón <strong>Visualización</strong> activa
      una <strong>Vista a escala real</strong>, en la que un grado del cielo del testigo ocupa un grado de su propia vista. Indique allí si su
      <strong>pantalla</strong> es plana o curva, y su <strong>ancho visto desde donde está</strong>, en grados (de 10° a 150°, 50° mientras
      no lo diga): una pantalla plana vista desde tan lejos como es de ancha abarca unos 53°. Una pantalla plana se dibuja entonces en
      proyección rectilínea, donde las líneas rectas siguen rectas, exacta para un ojo frente a su centro. Una curva se dibuja en proyección
      cilíndrica, que sigue el ángulo que gira la cabeza a lo ancho y es recta de abajo arriba, exacta vista desde su centro de curvatura: el
      ángulo que hay que dar es aquel bajo el que se ve la pantalla desde allí. En pantalla completa, ese ángulo es el de toda la pantalla; en
      una página, el reproductor solo toma su parte, y un reproductor más pequeño muestra una franja de cielo más estrecha a la misma escala.
      El ajuste se guarda en su navegador, para todos los reproductores de todas las páginas, como las unidades. Solo vale para un
      avistamiento a simple vista: uno grabado con una cámara o un teléfono conserva el encuadre y la proyección de ese aparato, y la opción
      aparece desactivada. Es una manera de mostrar la escena, y nada de ello se escribe en la grabación.</p>
  </div>
</section>
`,
      it: `
<section class="band">
  <div class="wrap prose-wide">
    <p>La forma disegnata da un testimone, collocata nel cielo, nell'orizzonte, nel meteo e nel suolo
      reali della data, dell'ora e del luogo della registrazione, e nascosta da ciò che le stava davanti —
      con i comandi di riproduzione sotto. È l'elemento su cui si costruiscono gli altri due.</p>
    <pre><code>&lt;rr0-scene src="sighting.json"&gt;&lt;/rr0-scene&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Membro</th><th>Tipo</th><th>Cosa fa</th></tr>
      <tr><td><code>src</code></td><td>attributo</td><td>URL di una registrazione, caricata alla connessione e a ogni cambiamento</td></tr>
      <tr><td><code>sightingData</code></td><td>proprietà</td><td>La registrazione come oggetto semplice (vedere <a href="/docs/format/">il formato</a>) — da rileggere dopo la modifica, o da impostare invece di usare <code>src</code></td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>metodo (async)</td><td>Ciò che l'attributo innesca internamente. Attendilo quando la registrazione deve essere GIÀ caricata prima di fare qualsiasi altra cosa</td></tr>
      <tr><td><code>ufoElement</code></td><td>proprietà (lettura)</td><td>Il livello di riproduzione che compone — la cronologia, i comandi, il canvas su cui agisce il puntatore — e, attraverso di esso, tutti i membri di riproduzione qui sotto</td></tr>
      <tr><td><code>sceneRenderer</code></td><td>proprietà (lettura)</td><td>Il motore di rendering 3D, per ciò che nient'altro espone</td></tr>
      <tr><td><code>show-compass</code></td><td>attributo</td><td>Le etichette N/NE/E/… lungo l'orizzonte. Disattivato per impostazione predefinita: utile quando si imposta una direzione, rumore quando si guarda</td></tr>
      <tr><td><code>star-catalog-src</code> / <code>deep-star-catalog-src</code></td><td>attributo</td><td>Da dove caricare il catalogo stellare, quando ne ospiti una tua copia invece di quella accanto al bundle: il livello base (fino alla magnitudine 7,5, caricato da ogni scena) e il livello profondo (da 7,5 a 9, caricato solo da una registrazione il cui strumento va oltre 7,5)</td></tr>
      <tr><td><code>max-pixel-ratio</code></td><td>attributo</td><td>Il massimo di pixel del dispositivo per pixel CSS con cui la scena può disegnare; quello dello schermo stesso, fino a 2, se assente. La scena lo abbassa da sé finché i fotogrammi sono in ritardo</td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attributo</td><td>Passati tali e quali al livello di riproduzione sottostante — scrivili sul tag che la tua pagina contiene davvero</td></tr>
    </table>
    </div>
    <p>Al passaggio del puntatore nomina ciò che c'è sotto — una stella con la sua magnitudine e la sua altezza, un pianeta,
      una cometa, un edificio, un altro testimone — e non dice nulla dove il suolo nasconde ciò che stai
      indicando.</p>
    <p>Il pulsante <q>©</q> nel suo angolo elenca i crediti di ciò che mostra — le immagini del
      suolo e della mappa, i modelli, le foto del luogo, i suoni. Dentro
      <code>&lt;rr0-sighting&gt;</code> il pulsante è nascosto: sono nel suo pannello <q>i</q>.</p>

    <h2>La riproduzione, su <code>ufoElement</code></h2>
    <p>Tutto ciò che riguarda la riproduzione della registrazione sta una proprietà più in basso, nel livello di riproduzione —
      <code>scene.ufoElement.play()</code> — lo stesso livello che gli altri due componenti raggiungono attraverso
      la propria <code>scene</code>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Membro</th><th>Tipo</th><th>Cosa fa</th></tr>
      <tr><td><code>src</code></td><td>attributo</td><td>URL di una registrazione, caricata alla connessione e a ogni cambiamento</td></tr>
      <tr><td><code>sightingData</code></td><td>proprietà</td><td>La registrazione come oggetto semplice (vedere <a href="/docs/format/">il formato</a>) — da rileggere dopo la modifica, o da impostare invece di usare <code>src</code></td></tr>
      <tr><td><code>sighting</code></td><td>proprietà (lettura)</td><td>Il modello vivo: ora e luogo reali più la cronologia della registrazione</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>metodo (async)</td><td>Ciò che l'attributo innesca internamente. Attendilo quando la registrazione deve essere GIÀ caricata prima di fare qualsiasi altra cosa — riprodurre prima che si risolva trova una cronologia di durata zero</td></tr>
      <tr><td><code>play()</code> / <code>pause()</code></td><td>metodo</td><td>Dicono quale stato si vuole, invece di invertire quello attuale</td></tr>
      <tr><td><code>togglePlayPause()</code></td><td>metodo</td><td>Ciò che fanno il pulsante, il clic e la barra spaziatrice</td></tr>
      <tr><td><code>toggleInspection()</code></td><td>metodo</td><td>Ciò che fa la lente: mette in pausa e lascia che il lettore si guardi intorno dal posto del testimone (trascinare per girare, rotella o pizzico per ingrandire, direzione, orizzonte e campo indicati sulla scena, Maiusc premuto per vedere ciò che brucia l'esposizione di un apparecchio), oppure torna allo sguardo del testimone, come Esc e la riproduzione. Nulla di tutto ciò viene scritto nella registrazione. Offerto da <code>&lt;rr0-scene&gt;</code>, che ha una scena da percorrere, e mai in un editor</td></tr>
      <tr><td><code>playbackState</code></td><td>proprietà (lettura)</td><td><code>"stopped"</code>, <code>"playing"</code> o <code>"paused"</code></td></tr>
      <tr><td><code>currentTime</code></td><td>proprietà</td><td>La testina di riproduzione, nelle unità proprie della cronologia — <em>non</em> in millisecondi reali, vedere <code>positionLabel</code></td></tr>
      <tr><td><code>seekableDuration</code></td><td>proprietà (lettura)</td><td>L'intervallo che <code>currentTime</code> può assumere</td></tr>
      <tr><td><code>autoReplayEnabled</code></td><td>proprietà</td><td>La ripetizione in loop, disattivata per impostazione predefinita: una riproduzione va una volta, poi emette <code>ended</code>. <strong>Attivala</strong> per un loop</td></tr>
      <tr><td><code>positionLabel</code> / <code>durationLabel</code></td><td>proprietà (lettura)</td><td>La posizione e la durata già formattate dall'elemento: l'ora dell'orologio quando l'osservazione indica una data e la sua durata è nota, il tempo trascorso altrimenti. Un clic su uno dei due contatori sotto la barra (o Invio su di esso) passa dall'uno all'altro, ed emette <code>timedisplaychange</code></td></tr>
      <tr><td><code>refresh()</code></td><td>metodo</td><td>Rilegge la durata e ridisegna — chiamalo dopo aver modificato <code>sighting.timeline</code> dall'esterno</td></tr>
      <tr><td><code>canvasElement</code> / <code>renderer</code></td><td>proprietà (lettura)</td><td>Il <code>&lt;canvas&gt;</code>, e il renderer che ci dipinge sopra</td></tr>
      <tr><td><code>enableClickToPlay</code></td><td>proprietà</td><td>Se un clic avvia o ferma la riproduzione e un doppio clic attiva o disattiva lo schermo intero (entrambe le cose, o nessuna). Il doppio clic riporta anche la riproduzione allo stato in cui era prima del suo primo clic. Impostala a false dove il canvas ti serve per altro</td></tr>
      <tr><td><code>fullscreenTarget</code></td><td>proprietà</td><td>Quale elemento viene ingrandito dal pulsante schermo intero. <code>&lt;rr0-scene&gt;</code> la imposta sul proprio palco, così che sia il cielo ad andare a schermo intero e non solo il livello sovrapposto. Dove il browser non offre lo schermo intero (un iPhone, un iframe senza <code>allow="fullscreen"</code>), l'elemento riempie invece la finestra, ed Esc ne esce allo stesso modo</td></tr>
      <tr><td><code>show-observer-map</code></td><td>attributo</td><td>Se la mappa del punto in cui si trovava il testimone parte aperta: presente la apre, <code>"false"</code> la tiene chiusa. Assente, decide la registrazione: il suo <code>observerMap</code> se lo indica, altrimenti aperta quando il testimone si è spostato (una camminata in un campo, un tragitto in auto, un volo), chiusa quando è rimasto dov'era. La mappa aperta automaticamente per un tragitto si chiude all’arrivo del testimone e riappare se si torna indietro. Si può sempre aprire o chiudere se la registrazione indica un luogo</td></tr>
      <tr><td><code>toggleObserverMap()</code></td><td>metodo</td><td>Ciò che fa quel pulsante. Sulla mappa stessa la rotella ingrandisce attorno al puntatore, e i suoi pulsanti ingrandiscono e tornano al percorso intero. I suoi bordi la ridimensionano, e un doppio clic la estende a tutta l'immagine, poi la rimette al suo posto. Un trascinamento sposta la mappa altrove sull'immagine; in ispezione, nell'editor o su tutta l'immagine, sposta il terreno. Un clic su un segno gira la vista verso di esso, o va al suo momento, solo in ispezione e nell'editor. In un caso, un clic su un testimone, lì o nell'immagine, propone la sua interpretazione e la sua testimonianza; nell'immagine, anche un clic destro o un dito tenuto su di lui. Un clic destro sulla mappa, o un dito tenuto su di essa, propone di nasconderla. Ingrandita, si ricentra sul testimone ogni volta che questi ne raggiunge il bordo, perché non ne esca mai; in ispezione, resta dove è stata messa</td></tr>
      <tr><td><code>observerPlacing</code></td><td>proprietà</td><td>Se un clic sul suolo libero della mappa emette <code>observerplace</code> con <code>{ lat, lng }</code> — disattivata per impostazione predefinita, perché dire dove si trovava il testimone spetta alla registrazione. L'editor la attiva e scrive la posizione alla testina di riproduzione</td></tr>
      <tr><td><code>hide-milestones</code></td><td>attributo</td><td>Toglie i momenti nominati del resoconto — le tacche lungo la barra, la didascalia che nomina quello in riproduzione e i punti con lettera sulla mappa. Compaiono ovunque una registrazione ne nomini qualcuno, quindi questo è l'unico modo di dire il contrario</td></tr>
      <tr><td><code>toggleMilestones()</code></td><td>metodo</td><td>Ciò che fa quel pulsante</td></tr>
    </table>
    </div>
    <p>I momenti nominati e la mappa sono le sole due cose che questo elemento mostra o nasconde per impostazione predefinita
      (i momenti visibili, la mappa nascosta), e la differenza è voluta. I momenti nominati di una registrazione sono le sue stesse parole su di sé, quindi
      si mostrano ovunque esistano; la mappa costa richieste di tile a una terza parte la prima volta che si
      apre, e non spetta a una pagina spenderle per conto di un lettore senza dirlo. In entrambi i casi il
      lettore conserva i due pulsanti, accanto a quello dello schermo intero — una pagina che imposta un valore predefinito non è una pagina
      che vieta il contrario.</p>
    <h3 id="playback-controls">Comandi di riproduzione e scorciatoie da tastiera</h3>
    <p>Passa il puntatore sull'immagine per vedere i comandi. A schermo intero scompaiono dopo 3 secondi
      senza muovere il mouse, anche in pausa. Muovi il mouse o premi un tasto per farli riapparire.
      Restano visibili mentre trascini un cursore, usi un menu o passi da un comando all'altro con la tastiera.</p>
    <p>Premi <kbd>U</kbd> per nascondere i comandi sull’immagine, compresa la mappa. Restano nascosti anche se muovi il mouse.
      Premi di nuovo <kbd>U</kbd> per mostrarli e ripristinare la modalità automatica. La mappa riappare se era aperta.</p>
    <p>La didascalia del momento in corso resta visibile. Scende in fondo all’immagine quando la barra di riproduzione
      scompare, automaticamente o con <kbd>U</kbd>, e risale quando la barra riappare.</p>
    <p>Quando il lettore o l'editor ha il focus, <kbd>F</kbd> attiva o disattiva lo schermo intero,
      <kbd>K</kbd> avvia o mette in pausa la riproduzione e <kbd>M</kbd> disattiva o riattiva l'audio.
      Le scorciatoie lasciano liberi i campi di testo e gli elenchi a discesa.
      Sull'immagine o sulla barra del tempo, anche <kbd>Spazio</kbd> avvia o mette in pausa la riproduzione.
      Sulla barra del tempo del lettore, <kbd>←</kbd> torna indietro di 5 s e <kbd>→</kbd> avanza di 5 s.
      Avviare o mettere in pausa, con un tasto, con il pulsante o con un
      clic sull'immagine, ne mostra il simbolo per un istante al centro dell'immagine.</p>
    <h3 id="vision-optics">Visione periferica e nitidezza degli obiettivi</h3>
    <p>In un'osservazione visiva i dettagli fini e le piccole differenze di colore si attenuano allontanandosi dalla direzione
      dello sguardo indicata nel racconto. Di notte una stella debole può vedersi meglio guardando appena di lato. Questa
      approssimazione vale anche per binocoli e telescopi. La <strong>vista oggettiva</strong> si attiva solo durante l’ispezione o a riproduzione ferma
      nell’editor. La riproduzione nell’editor ripristina la visione del testimone. Le fotocamere mantengono la propria ottica.</p>
    <p>Per gli obiettivi con un profilo, la nitidezza diminuisce verso i bordi anche nella vista oggettiva. La perdita è stimata
      in base all’obiettivo, alla focale e all’apertura. Se si conosce solo il corpo macchina, l’effetto resta disattivato.</p>
    <p><strong>Come interpretare l’immagine.</strong> A 48° dalla direzione dello sguardo, il modello dà un angolo minimo
      di risoluzione di 25 minuti d’arco. Il valore è un’estrapolazione degli <a href="${visionSources.resolution}">studi
      di Latham e Whitaker</a>. Si può <a href="${visionSources.stars}">percepire un debole punto luminoso nel cielo</a>
      senza distinguerne la forma o le <a href="${visionSources.colour}">lievi sfumature di colore</a>.</p>
    <p>Le <a href="${visionSources.optics}">curve di Canon</a> mostrano come varia il contrasto dal centro ai bordi.
      UfoAtHome stima la sfocatura aggiuntiva negli angoli. I profili non sono calibrati sui singoli obiettivi.
      <a href="${visionSources.model}" hreflang="en">Calcoli, profili ottici e fonti (in inglese)</a></p>
    <p id="inspecting">Per guardare oltre lo sguardo del testimone, la <strong>lente</strong>, tra i comandi, mette in pausa la ricostruzione
      e apre un'ispezione dal posto del testimone: trascinare gira la vista in ogni direzione, la rotella, un pizzico o i tasti
      <kbd>+</kbd> e <kbd>−</kbd> ingrandiscono attorno al punto sotto il puntatore, fino a un grado di campo, e
      riducono oltre il campo che guardava il testimone. La direzione, l'orizzonte con
      la sua inclinazione e il campo sono indicati sull'immagine, e un clic non avvia più la riproduzione. Per una registrazione fatta con una
      fotocamera o un telefono, tenere premuto <kbd>Maiusc</kbd> mostra l'immagine senza ciò che l'esposizione dell'apparecchio brucia: la
      cosa più luminosa dell'inquadratura (una lampada, il disco della Luna) arriva allora appena al bianco, il che mostra una fase della Luna
      o la forma di una luce che l'abbagliamento dell'apparecchio nascondeva. <kbd>Esc</kbd>, di nuovo la lente o Riproduci riportano lo
      sguardo del testimone. Nulla di ciò viene scritto nella registrazione: il fenomeno disegnato mantiene la direzione e la dimensione
      angolare che gli dà il resoconto. La lente è offerta una volta avviata la ricostruzione, dove c'è una scena da esplorare, e mai
      nell'editor, che gira e ingrandisce la propria vista.</p>
    <h3 id="viewing">Proiezione e dimensioni apparenti</h3>
    <p>Per le osservazioni a occhio nudo, il lettore proietta le direzioni del cielo su un’immagine piana.
      La vista predefinita mantiene l’orizzonte orizzontale e limita la deformazione degli oggetti ai bordi.
      Su uno schermo 16/9, con un campo verticale di 100° e lo sguardo alzato di 50°, l’orizzonte coincide
      con il bordo inferiore. I rilievi e gli edifici conservano il loro profilo. Avvicinando lo sguardo allo zenit,
      la proiezione cambia gradualmente affinché un piccolo disco resti rotondo anche ai bordi dell’immagine.</p>
    <p>Con lo sguardo all’orizzonte e un campo verticale di 60° su 720 pixel di altezza, un grado occupa
      12 pixel sulla verticale centrale.
      Altrove la scala varia. Per confrontare gli oggetti, usate le loro dimensioni angolari nella registrazione.
      Lo zoom ne modifica le dimensioni sullo schermo.</p>
    <p>Il pulsante
      <strong>Visualizzazione</strong> attiva una <strong>Vista in scala reale</strong>, in cui un grado del cielo del testimone occupa un grado
      della propria vista. Vi si indica se lo <strong>schermo</strong> è piatto o curvo, e la sua <strong>larghezza vista da dove si
      trova</strong>, in gradi (da 10° a 150°, 50° finché non lo si dice): uno schermo piatto visto da una distanza pari alla sua larghezza
      copre circa 53°. Uno schermo piatto è allora disegnato in proiezione rettilinea, in cui le linee rette restano rette, esatta per un occhio
      di fronte al suo centro. Uno curvo è disegnato in proiezione cilindrica, che segue l'angolo di cui gira la testa in larghezza e resta
      dritta dal basso in alto, esatta vista dal suo centro di curvatura: l'angolo da dare è quello sotto cui si vede lo schermo da lì. A schermo
      intero, quell'angolo è quello di tutto lo schermo; in una pagina, il lettore ne prende solo la sua parte, e un lettore più piccolo mostra
      quindi una fetta di cielo più stretta alla stessa scala. L'impostazione è conservata nel browser, per tutti i lettori di tutte le pagine,
      come le unità. Vale solo per un avvistamento a occhio nudo: uno registrato con una fotocamera o un telefono mantiene l'inquadratura e la
      proiezione di quell'apparecchio, e l'opzione vi appare disattivata. È un modo di mostrare la scena, e nulla ne viene scritto nella
      registrazione.</p>
  </div>
</section>
`
    }
  },
  {
    slug: "docs/components/sighting",
    subpath: "sighting",
    size: { en: "249 KB", fr: "249 Ko", es: "249 KB", it: "249 KB" },
    tag: "rr0-sighting",
    lede: {
      en: "The standard sighting view",
      fr: "La vue standard d'une observation",
      es: "La vista estándar de un avistamiento",
      it: "La vista standard di un avvistamento"
    },
    description: {
      en: "The standard view of a real account: one witness or several, its toolbar and its members.",
      fr: "La vue standard d'un compte rendu réel : un ou plusieurs témoins, sa barre d'outils et ses membres.",
      es: "La vista estándar de un relato real: uno o varios testigos, su barra de herramientas y sus miembros.",
      it: "La vista standard di un resoconto reale: uno o più testimoni, la sua barra degli strumenti e i suoi membri."
    },
    body: {
      en: `
<section class="band">
  <div class="wrap prose-wide">
    <p>The default for a real sighting, one witness or several. It composes an
      <code>&lt;rr0-scene&gt;</code> and adds the toolbar: who is testifying, and the <q>i</q> panel
      with the sighting's own metadata and its credits, and a share button: the link that replays it, and its embed lines.</p>
    <pre><code>&lt;rr0-sighting src="sighting.json"&gt;&lt;/rr0-sighting&gt;
&lt;rr0-sighting src="case.json"&gt;&lt;/rr0-sighting&gt;  &lt;!-- a case, and all its witnesses --&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Member</th><th>Kind</th><th>What it does</th></tr>
      <tr><td><code>src</code></td><td>attribute</td><td>A single recording, or a <a href="/docs/format/#several-observers-the-case">case</a> whose sighting events list several (the element tells the two apart by their structure). A bare array of recordings is refused: list them as the sighting events of a case</td></tr>
      <tr><td><code>observerUrls</code></td><td>property</td><td>The recordings to show, as a plain array of URLs, instead of <code>src</code>. Setting it again keeps the witness on show if the new list still has them</td></tr>
      <tr><td><code>sightingData</code></td><td>property</td><td>One recording, set directly — for a page holding one in memory rather than at a URL</td></tr>
      <tr><td><code>scene</code></td><td>property (read)</td><td>The composed <code>&lt;rr0-scene&gt;</code>, and through <code>scene.ufoElement</code> the playback members</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>method (async)</td><td>What the attribute triggers</td></tr>
      <tr><td><code>show-labels</code></td><td>attribute</td><td>The strip of chips stating the recording under the picture, boxed by group (summary, sighting, position, time, weather, sound, witness): the date said in words with its weekday, and a <q>Description</q> chip that shows the first words of the account and opens the whole text, scrolling past a height cap, in place of the chips. Off by default on the element — the player's own page turns it on — and a reader can open or close it from the <q>i</q> panel</td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attribute</td><td>Passed down through the composed <code>&lt;rr0-scene&gt;</code> to the player that owns them</td></tr>
      <tr><td><code>start-time</code></td><td>attribute</td><td>Where the recording opens, as a length of time from its start: seconds (<code>125</code>), <code>1:30</code>, <code>1m30s</code> or an ISO 8601 duration (<code>PT1M30S</code>). Applied once, to the recording the element loads next; a value past the end opens at the end</td></tr>
      <tr><td><code>start-clock</code></td><td>attribute</td><td>Where the recording opens, as a time said during the sighting, in its local time: <code>02:33:15</code>, or with the day <code>2026-08-11T02:33:15</code>. The recording's own start places it; it wins over <code>start-time</code> when it can, and is ignored for a recording that does not say its time of day</td></tr>
      <tr><td><code>compare-account</code></td><td>attribute</td><td>Starts with the witness's account shown beside any reading chosen, and measured against it</td></tr>
    </table>
    </div>
    <p>A recording that names no witness gets no “account by” line at all, which is the accurate
      thing to say of a sky set up to show a halo.</p>
    <p>Every witness's recording is fetched as soon as the list is known, so picking another one
      is immediate. The list names each by its <code>title</code>, else first names and last name,
      else <code>id</code>; one that names nobody is numbered by its place in the list.</p>
    <p>The <q>i</q> panel opens as a popover, which Escape or a click outside closes (a click
      outside only, on a browser without popovers). It states the case, the date, the place, the
      account and the tags; date, place and tags leave it while the <code>show-labels</code> strip
      already states them. The date is on the witness's own clock (<code>utcOffsetHours</code>, or
      one approximated from the longitude), not the reader's. The version at its foot opens this
      sighting in the editor. The description leaves it too while the chips show: it is in their
      <q>Summary</q> box, opened with a click.</p>
    <p>The <q>Share</q> button, among the player's own, opens one dialog giving the link or the embed code
      (the code in an editor that wraps its lines and can be edited), for the player or for the editor, with
      the options of <a href="/docs/share/">the sharing page</a> each offered as the player is. The embed code loads the element from wherever
      this copy of it was itself loaded, so a snippet copied from a local or staging copy points back at that
      copy.</p>
  </div>
</section>
`,
      fr: `
<section class="band">
  <div class="wrap prose-wide">
    <p>Le composant à utiliser pour une observation réelle, qu'il y ait un témoin ou plusieurs. Il
      contient un <code>&lt;rr0-scene&gt;</code> et y ajoute une barre d'outils : le choix du témoin,
      le panneau <q>i</q> (métadonnées de l'observation et crédits) et un bouton de partage (le lien
      qui rejoue l'observation et le code pour l'intégrer).</p>
    <pre><code>&lt;rr0-sighting src="sighting.json"&gt;&lt;/rr0-sighting&gt;
&lt;rr0-sighting src="case.json"&gt;&lt;/rr0-sighting&gt;  &lt;!-- un dossier, et tous ses témoins --&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Membre</th><th>Nature</th><th>Rôle</th></tr>
      <tr><td><code>src</code></td><td>attribut</td><td>Un enregistrement, ou un <a href="/docs/format/#several-observers-the-case">dossier</a> dont les événements sighting en listent plusieurs (l'élément distingue l'un de l'autre à leur structure). Un simple tableau d'enregistrements est refusé : listez-les comme événements sighting d'un dossier</td></tr>
      <tr><td><code>observerUrls</code></td><td>propriété</td><td>Les enregistrements à montrer, comme simple tableau d'URLs, au lieu de <code>src</code>. Lui donner une nouvelle liste garde le témoin affiché si elle le contient encore</td></tr>
      <tr><td><code>sightingData</code></td><td>propriété</td><td>Un enregistrement posé directement — pour une page qui en tient un en mémoire plutôt qu'à une URL</td></tr>
      <tr><td><code>scene</code></td><td>propriété (lecture)</td><td>Le <code>&lt;rr0-scene&gt;</code> qu'il contient, et par <code>scene.ufoElement</code> les membres de lecture</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>méthode (async)</td><td>Ce que déclenche l'attribut</td></tr>
      <tr><td><code>show-labels</code></td><td>attribut</td><td>Sous l'image, un bandeau de pastilles qui résument l'enregistrement, rangées par groupe (résumé, observation, position, moment, météo, son, témoin). La date y est écrite en toutes lettres avec son jour de la semaine ; une pastille <q>Description</q> montre les premiers mots du récit et, d'un clic, affiche le texte entier à la place des pastilles (avec défilement au-delà d'une hauteur maximale). Désactivé par défaut sur l'élément (la page du lecteur l'active) ; le visiteur peut l'ouvrir ou le fermer depuis le panneau <q>i</q></td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attribut</td><td>Transmis à travers le <code>&lt;rr0-scene&gt;</code> qu'il contient jusqu'à la couche de lecture qui les gère</td></tr>
      <tr><td><code>start-time</code></td><td>attribut</td><td>Où l'enregistrement s'ouvre, comme une durée depuis son début : des secondes (<code>125</code>), <code>1:30</code>, <code>1m30s</code> ou une durée ISO 8601 (<code>PT1M30S</code>). Appliqué une fois, à l'enregistrement que l'élément charge ensuite ; une valeur au-delà de la fin ouvre à la fin</td></tr>
      <tr><td><code>start-clock</code></td><td>attribut</td><td>Où l'enregistrement s'ouvre, comme une heure dite pendant l'observation, à son heure locale : <code>02:33:15</code>, ou avec le jour <code>2026-08-11T02:33:15</code>. Elle est située par rapport au début déclaré de l'enregistrement ; elle l'emporte sur <code>start-time</code> quand elle le peut, et est ignorée pour un enregistrement qui n'indique pas l'heure de la journée</td></tr>
      <tr><td><code>compare-account</code></td><td>attribut</td><td>Affiche dès le départ le récit du témoin à côté de la lecture choisie, et le compare à elle</td></tr>
    </table>
    </div>
    <p>Un enregistrement qui ne nomme aucun témoin n'affiche aucune ligne « compte rendu de » : c'est
      ce qu'il faut pour un ciel préparé seulement pour montrer un halo.</p>
    <p>L'enregistrement de chaque témoin est chargé dès que la liste est connue : en choisir
      un autre est immédiat. La liste nomme chacun par son <code>title</code>, sinon ses prénoms et
      son nom, sinon son <code>id</code> ; un enregistrement qui ne nomme personne est numéroté selon
      sa place dans la liste.</p>
    <p>Le panneau <q>i</q> s'ouvre en <i lang="en">popover</i>, que ferment Échap ou un clic à
      l'extérieur (seulement un clic à l'extérieur, sur un navigateur sans <i lang="en">popover</i>).
      Il indique le dossier, la date, le lieu, le compte rendu et les tags ; date, lieu et tags n'y
      figurent pas quand le bandeau <code>show-labels</code> les affiche déjà. La date est donnée à
      l'heure locale du témoin (<code>utcOffsetHours</code>, ou un décalage estimé d'après la
      longitude), pas à celle du visiteur. Le numéro de version, en bas du panneau, ouvre cette
      observation dans l'éditeur. La description n'y figure pas non plus quand les pastilles sont
      affichées : elle est alors dans leur groupe <q>Résumé</q>, qu'un clic ouvre.</p>
    <p>Le bouton <q>Partager</q>, parmi ceux du lecteur, ouvre une seule fenêtre qui donne le lien ou le code d'intégration
      (le code dans un éditeur qui passe à la ligne et qu'on peut modifier), pour le lecteur ou pour l'éditeur, avec
      les options décrites sur <a href="/docs/share/">la page de partage</a>, chacune réglée d'emblée sur l'état actuel du lecteur. Le code
      d'intégration charge l'élément depuis l'endroit d'où cet exemplaire du lecteur a lui-même été chargé :
      un extrait copié depuis une installation locale ou de recette pointe donc vers elle.</p>
  </div>
</section>
`,
      es: `
<section class="band">
  <div class="wrap prose-wide">
    <p>La opción por defecto para un avistamiento real, con uno o varios testigos. Compone un
      <code>&lt;rr0-scene&gt;</code> y añade la barra de herramientas: quién da su relato, y el panel <q>i</q>
      con los metadatos propios de la observación y sus créditos, y un botón de compartir: el enlace que la reproduce, y sus líneas de inserción.</p>
    <pre><code>&lt;rr0-sighting src="sighting.json"&gt;&lt;/rr0-sighting&gt;
&lt;rr0-sighting src="case.json"&gt;&lt;/rr0-sighting&gt;  &lt;!-- un caso, y todos sus testigos --&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Miembro</th><th>Tipo</th><th>Qué hace</th></tr>
      <tr><td><code>src</code></td><td>atributo</td><td>Una sola grabación, o un <a href="/docs/format/#several-observers-the-case">caso</a> cuyos eventos sighting enumeran varias (el elemento distingue uno de otro por su estructura). Un simple array de grabaciones se rechaza: enuméralas como los eventos sighting de un caso</td></tr>
      <tr><td><code>observerUrls</code></td><td>propiedad</td><td>Las grabaciones que mostrar, como simple array de URL, en lugar de <code>src</code>. Volver a asignarla mantiene el testigo mostrado si la nueva lista aún lo contiene</td></tr>
      <tr><td><code>sightingData</code></td><td>propiedad</td><td>Una grabación, asignada directamente — para una página que la tiene en memoria en lugar de en una URL</td></tr>
      <tr><td><code>scene</code></td><td>propiedad (lectura)</td><td>El <code>&lt;rr0-scene&gt;</code> compuesto, y a través de <code>scene.ufoElement</code> los miembros de reproducción</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>método (async)</td><td>Lo que el atributo desencadena</td></tr>
      <tr><td><code>show-labels</code></td><td>atributo</td><td>La franja de chips que enuncian la grabación bajo la imagen, agrupados (resumen, observación, posición, momento, tiempo, sonido, testigo): la fecha dicha con palabras y su día de la semana, y un chip <q>Descripción</q> que muestra las primeras palabras del relato y abre el texto entero, con desplazamiento pasada una altura máxima, en lugar de los chips. Desactivada por defecto en el elemento — la página del reproductor la activa — y un lector puede abrirla o cerrarla desde el panel <q>i</q></td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>atributo</td><td>Se transmiten a través del <code>&lt;rr0-scene&gt;</code> compuesto hasta el reproductor que los posee</td></tr>
      <tr><td><code>start-time</code></td><td>atributo</td><td>Dónde se abre la grabación, como una duración desde su inicio: segundos (<code>125</code>), <code>1:30</code>, <code>1m30s</code> o una duración ISO 8601 (<code>PT1M30S</code>). Se aplica una vez, a la grabación que el elemento carga a continuación; un valor más allá del final abre al final</td></tr>
      <tr><td><code>start-clock</code></td><td>atributo</td><td>Dónde se abre la grabación, como una hora dicha durante la observación, en su hora local: <code>02:33:15</code>, o con el día <code>2026-08-11T02:33:15</code>. El inicio de la grabación la sitúa; prevalece sobre <code>start-time</code> cuando puede, y se ignora en una grabación que no dice su hora</td></tr>
      <tr><td><code>compare-account</code></td><td>atributo</td><td>Empieza con el relato del testigo mostrado junto a la lectura elegida, y medido contra ella</td></tr>
    </table>
    </div>
    <p>Una grabación que no nombra a ningún testigo no muestra ninguna línea “relato de”, que es lo exacto
      que cabe decir de un cielo preparado para mostrar un halo.</p>
    <p>La grabación de cada testigo se carga en cuanto se conoce la lista, así que elegir otra
      es inmediato. La lista nombra a cada uno por su <code>title</code>, si no por sus nombres y apellido,
      si no por su <code>id</code>; uno que no nombra a nadie se numera según su lugar en la lista.</p>
    <p>El panel <q>i</q> se abre como un <i lang="en">popover</i>, que Escape o un clic fuera cierran (solo un clic
      fuera, en un navegador sin <i lang="en">popover</i>). Indica el caso, la fecha, el lugar, el
      relato y las etiquetas; fecha, lugar y etiquetas desaparecen de él mientras la franja <code>show-labels</code>
      ya los indica. La fecha está en la hora del propio testigo (<code>utcOffsetHours</code>, o
      una aproximada a partir de la longitud), no en la del lector. La versión al pie abre esta
      observación en el editor. La descripción también lo deja mientras los chips se muestran: está en su caja
      <q>Resumen</q>, que se abre con un clic.</p>
    <p>El botón <q>Compartir</q>, entre los del reproductor, abre una sola ventana que da el enlace o el código para insertar
      (el código en un editor que ajusta las líneas y se puede modificar), para el reproductor o para el editor, con
      las opciones de <a href="/docs/share/">la página de compartir</a>, cada una ofrecida tal como está el reproductor. El código carga el elemento desde dondequiera que esta copia
      se cargó a su vez, así que un fragmento copiado desde una copia local o de pruebas apunta de vuelta a esa
      copia.</p>
  </div>
</section>
`,
      it: `
<section class="band">
  <div class="wrap prose-wide">
    <p>La scelta predefinita per un avvistamento reale, con uno o più testimoni. Compone un
      <code>&lt;rr0-scene&gt;</code> e aggiunge la barra degli strumenti: chi rende il resoconto, e il pannello <q>i</q>
      con i metadati propri dell'osservazione e i suoi crediti, e un pulsante di condivisione: il link che la riproduce, e le sue righe di incorporamento.</p>
    <pre><code>&lt;rr0-sighting src="sighting.json"&gt;&lt;/rr0-sighting&gt;
&lt;rr0-sighting src="case.json"&gt;&lt;/rr0-sighting&gt;  &lt;!-- un caso, e tutti i suoi testimoni --&gt;</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Membro</th><th>Tipo</th><th>Cosa fa</th></tr>
      <tr><td><code>src</code></td><td>attributo</td><td>Una sola registrazione, o un <a href="/docs/format/#several-observers-the-case">caso</a> i cui eventi sighting ne elencano diverse (l'elemento distingue l'uno dall'altro dalla loro struttura). Un semplice array di registrazioni viene rifiutato: elencale come eventi sighting di un caso</td></tr>
      <tr><td><code>observerUrls</code></td><td>proprietà</td><td>Le registrazioni da mostrare, come semplice array di URL, invece di <code>src</code>. Reimpostarla mantiene il testimone mostrato se la nuova lista lo contiene ancora</td></tr>
      <tr><td><code>sightingData</code></td><td>proprietà</td><td>Una registrazione, impostata direttamente — per una pagina che ne tiene una in memoria invece che a un URL</td></tr>
      <tr><td><code>scene</code></td><td>proprietà (lettura)</td><td>Il <code>&lt;rr0-scene&gt;</code> composto, e attraverso <code>scene.ufoElement</code> i membri di riproduzione</td></tr>
      <tr><td><code>loadFromSrc(url)</code></td><td>metodo (async)</td><td>Ciò che l'attributo innesca</td></tr>
      <tr><td><code>show-labels</code></td><td>attributo</td><td>La striscia di chip che enunciano la registrazione sotto l'immagine, raggruppati (riepilogo, osservazione, posizione, momento, meteo, suono, testimone): la data detta a parole con il suo giorno della settimana, e un chip <q>Descrizione</q> che mostra le prime parole del resoconto e apre il testo intero, con scorrimento oltre un'altezza massima, al posto dei chip. Disattivata per impostazione predefinita sull'elemento — la pagina del lettore la attiva — e un lettore può aprirla o chiuderla dal pannello <q>i</q></td></tr>
      <tr><td><code>show-observer-map</code> / <code>hide-milestones</code></td><td>attributo</td><td>Passati attraverso il <code>&lt;rr0-scene&gt;</code> composto fino al lettore che li possiede</td></tr>
      <tr><td><code>start-time</code></td><td>attributo</td><td>Dove si apre la registrazione, come una durata dall'inizio: secondi (<code>125</code>), <code>1:30</code>, <code>1m30s</code> o una durata ISO 8601 (<code>PT1M30S</code>). Applicato una volta, alla registrazione che l'elemento carica dopo; un valore oltre la fine apre alla fine</td></tr>
      <tr><td><code>start-clock</code></td><td>attributo</td><td>Dove si apre la registrazione, come un'ora detta durante l'osservazione, nella sua ora locale: <code>02:33:15</code>, o con il giorno <code>2026-08-11T02:33:15</code>. L'inizio della registrazione la colloca; prevale su <code>start-time</code> quando può, ed è ignorata per una registrazione che non dice la sua ora</td></tr>
      <tr><td><code>compare-account</code></td><td>attributo</td><td>Parte con il resoconto del testimone mostrato accanto alla lettura scelta, e misurato rispetto ad essa</td></tr>
    </table>
    </div>
    <p>Una registrazione che non nomina alcun testimone non ha nessuna riga “resoconto di”, ed è la cosa esatta
      da dire di un cielo preparato per mostrare un alone.</p>
    <p>La registrazione di ogni testimone viene caricata non appena la lista è nota, quindi sceglierne un'altra
      è immediato. La lista nomina ciascuno con il suo <code>title</code>, altrimenti con nomi e cognome,
      altrimenti con il suo <code>id</code>; uno che non nomina nessuno è numerato secondo il suo posto nella lista.</p>
    <p>Il pannello <q>i</q> si apre come <i lang="en">popover</i>, che Esc o un clic all'esterno chiudono (solo un clic
      all'esterno, su un browser senza <i lang="en">popover</i>). Indica il caso, la data, il luogo, il
      resoconto e i tag; data, luogo e tag ne escono finché la striscia <code>show-labels</code>
      li indica già. La data è all'ora del testimone stesso (<code>utcOffsetHours</code>, o
      un'ora approssimata dalla longitudine), non a quella del lettore. La versione in fondo apre questa
      osservazione nell'editor. Anche la descrizione lo lascia finché i chip sono mostrati: è nella loro scatola
      <q>Riepilogo</q>, che si apre con un clic.</p>
    <p>Il pulsante <q>Condividi</q>, tra quelli del lettore, apre un'unica finestra che dà il link o il codice da incorporare
      (il codice in un editor che va a capo e si può modificare), per il lettore o per l'editor, con
      le opzioni della <a href="/docs/share/">pagina di condivisione</a>, ciascuna offerta com'è il lettore. Il codice carica l'elemento da dovunque questa copia
      sia stata a sua volta caricata, così che uno snippet copiato da una copia locale o di staging rimandi a quella
      copia.</p>
  </div>
</section>
`
    },
    events: {
      en: `<div class="table-scroll">
    <table>
      <tr><th>Event</th><th>Fires</th><th>Where to listen</th></tr>
      <tr><td><code>observerchange</code></td><td>When the recording on show changes: loaded, set through <code>sightingData</code>, or another witness picked from the list. <code>detail.src</code> is its address, empty for a recording set by script</td><td>On this element. It does not bubble: listen on the <code>&lt;rr0-sighting&gt;</code> itself, then read <code>sightingData</code> back off it (its description, its id)</td></tr>
      <tr><td><code>recordingissues</code></td><td>Once a loaded recording has been checked against the format: <code>detail.issues</code> lists what was not played as written (a key nothing reads, a value of the wrong type or outside its list, a value made up because the file left it out), each with its <code>kind</code> and <code>path</code>. Empty when there is nothing to say. The same list is shown over the picture behind a ⚠, and written to the console</td><td>Anywhere above the element: it bubbles out of every shadow root</td></tr>
    </table>
    </div>`,
      fr: `<div class="table-scroll">
    <table>
      <tr><th>Événement</th><th>Quand</th><th>Où l'écouter</th></tr>
      <tr><td><code>observerchange</code></td><td>Quand l'enregistrement affiché change : chargé, posé par <code>sightingData</code>, ou un autre témoin choisi dans la liste. <code>detail.src</code> est son adresse, vide pour un enregistrement posé par script</td><td>Sur cet élément. Il n'est pas <i lang="en">bubbling</i> : écoutez sur le <code>&lt;rr0-sighting&gt;</code> lui-même, puis relisez son <code>sightingData</code> (sa description, son identifiant)</td></tr>
      <tr><td><code>recordingissues</code></td><td>Une fois qu'un enregistrement chargé a été vérifié par rapport au format : <code>detail.issues</code> liste ce qui n'a pas été joué comme écrit (une clé que rien ne lit, une valeur du mauvais type ou hors de sa liste, une valeur inventée parce que le fichier l'omettait), chacun avec son <code>kind</code> et son <code>path</code>. Vide quand il n'y a rien à dire. La même liste s'affiche sur l'image derrière un ⚠, et en console</td><td>N'importe où au-dessus de l'élément : il sort de tous les <i lang="en">shadow roots</i></td></tr>
    </table>
    </div>`,
      es: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Cuándo</th><th>Dónde escucharlo</th></tr>
      <tr><td><code>observerchange</code></td><td>Cuando cambia la grabación mostrada: cargada, asignada mediante <code>sightingData</code>, u otro testigo elegido en la lista. <code>detail.src</code> es su dirección, vacía para una grabación asignada por script</td><td>En este elemento. No hace <i lang="en">bubbling</i>: escucha en el propio <code>&lt;rr0-sighting&gt;</code> y luego vuelve a leer su <code>sightingData</code> (su descripción, su id)</td></tr>
      <tr><td><code>recordingissues</code></td><td>Una vez que una grabación cargada se ha comprobado contra el formato: <code>detail.issues</code> enumera lo que no se reprodujo tal como estaba escrito (una clave que nada lee, un valor de tipo erróneo o fuera de su lista, un valor inventado porque el archivo lo omitía), cada uno con su <code>kind</code> y su <code>path</code>. Vacía cuando no hay nada que decir. La misma lista se muestra sobre la imagen tras un ⚠, y se escribe en la consola</td><td>En cualquier parte por encima del elemento: se propaga fuera de todas las raíces shadow</td></tr>
    </table>
    </div>`,
      it: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Quando</th><th>Dove ascoltarlo</th></tr>
      <tr><td><code>observerchange</code></td><td>Quando cambia la registrazione mostrata: caricata, impostata tramite <code>sightingData</code>, o un altro testimone scelto dalla lista. <code>detail.src</code> è il suo indirizzo, vuoto per una registrazione impostata da script</td><td>Su questo elemento. Non fa <i lang="en">bubbling</i>: ascolta sul <code>&lt;rr0-sighting&gt;</code> stesso, poi rileggi il suo <code>sightingData</code> (la sua descrizione, il suo id)</td></tr>
      <tr><td><code>recordingissues</code></td><td>Una volta che una registrazione caricata è stata verificata rispetto al formato: <code>detail.issues</code> elenca ciò che non è stato riprodotto come scritto (una chiave che nulla legge, un valore del tipo sbagliato o fuori dalla sua lista, un valore inventato perché il file lo ometteva), ciascuno con il suo <code>kind</code> e il suo <code>path</code>. Vuota quando non c'è nulla da dire. La stessa lista è mostrata sull'immagine dietro un ⚠, e scritta nella console</td><td>Ovunque sopra l'elemento: si propaga fuori da tutte le shadow root</td></tr>
    </table>
    </div>`
    }
  },
  {
    slug: "docs/components/editor",
    subpath: "editor",
    size: { en: "293 KB", fr: "293 Ko", es: "293 KB", it: "293 KB" },
    events: {
      en: `<div class="table-scroll">
    <table>
      <tr><th>Event</th><th>Fires</th><th>Where to listen</th></tr>
      <tr><td><code>sightingchange</code></td><td>After an edit: a field written, an instrument chosen, a time zone derived, a shape moved along the timeline</td><td>On this element. It does not bubble, so listen on the <code>&lt;rr0-sighting-editor&gt;</code> itself — then read <code>sightingData</code> back off it</td></tr>
    </table>
    </div>`,
      fr: `<div class="table-scroll">
    <table>
      <tr><th>Événement</th><th>Quand</th><th>Où l'écouter</th></tr>
      <tr><td><code>sightingchange</code></td><td>Après une modification : un champ écrit, un instrument choisi, un fuseau dérivé, une forme déplacée sur la chronologie</td><td>Sur cet élément. Il n'est pas <i lang="en">bubbling</i> : écoutez sur le <code>&lt;rr0-sighting-editor&gt;</code> lui-même, puis relisez son <code>sightingData</code></td></tr>
    </table>
    </div>`,
      es: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Cuándo</th><th>Dónde escucharlo</th></tr>
      <tr><td><code>sightingchange</code></td><td>Tras una edición: un campo escrito, un instrumento elegido, una zona horaria deducida, una forma desplazada a lo largo de la línea de tiempo</td><td>En este elemento. No hace <i lang="en">bubbling</i>, así que escucha en el propio <code>&lt;rr0-sighting-editor&gt;</code> — y luego vuelve a leer su <code>sightingData</code></td></tr>
    </table>
    </div>`,
      it: `<div class="table-scroll">
    <table>
      <tr><th>Evento</th><th>Quando</th><th>Dove ascoltarlo</th></tr>
      <tr><td><code>sightingchange</code></td><td>Dopo una modifica: un campo scritto, uno strumento scelto, un fuso orario dedotto, una forma spostata lungo la cronologia</td><td>Su questo elemento. Non fa <i lang="en">bubbling</i>, quindi ascolta sul <code>&lt;rr0-sighting-editor&gt;</code> stesso — poi rileggi il suo <code>sightingData</code></td></tr>
    </table>
    </div>`
    },
    tag: "rr0-sighting-editor",
    lede: {
      en: "The editor",
      fr: "L'éditeur",
      es: "El editor",
      it: "L'editor"
    },
    description: {
      en: "The whole authoring toolbar: what it takes, what it gives back, and when it says so.",
      fr: "Toute la barre d'outils d'écriture : ce qu'elle prend, ce qu'elle rend, et quand elle le dit.",
      es: "Toda la barra de herramientas de edición: lo que recibe, lo que devuelve y cuándo lo avisa.",
      it: "Tutta la barra degli strumenti di creazione: cosa riceve, cosa restituisce, e quando lo segnala."
    },
    body: {
      en: `
<section class="band">
  <div class="wrap prose-wide">
    <p>A scene (<code>&lt;rr0-scene&gt;</code>) plus the authoring toolbar. Put it on a page where people should be able to
      describe or correct a sighting themselves.</p>
    <pre><code>&lt;rr0-sighting-editor&gt;&lt;/rr0-sighting-editor&gt;
&lt;rr0-sighting-editor src="sighting.json"&gt;&lt;/rr0-sighting-editor&gt;</code></pre>
    <p>Its canvas is an editing surface, so <code>enableClickToPlay</code> is off there: a click
      selects and drags a shape rather than toggling playback. What the eight groups of its toolbar
      do is <a href="/edit/">the editor's own page</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Member</th><th>Kind</th><th>What it does</th></tr>
      <tr><td><code>ufoElement</code></td><td>property (read)</td><td>Reaches through to the canvas, the timeline and the appearance work</td></tr>
      <tr><td><code>appearance</code></td><td>property</td><td>What the next shape drawn will look like: <code>{ presetId, color, transparency, haloScale, blur, brightness }</code>, <code>presetId</code> being <code>"oval"</code> or <code>"polygon"</code> and the others the <a href="/docs/format/timeline/#what-was-seen">shape fields</a> of the same names. Setting it takes only the fields you give</td></tr>
      <tr><td><code>sightingchange</code></td><td>event</td><td>Fires after every edit — the single signal that the recording has changed</td></tr>
    </table>
    </div>
  </div>
</section>
`,
      fr: `
<section class="band">
  <div class="wrap prose-wide">
    <p>Une scène (<code>&lt;rr0-scene&gt;</code>), plus la barre d'outils de saisie. À poser sur une page où l'on doit
      pouvoir décrire ou corriger une observation soi-même.</p>
    <pre><code>&lt;rr0-sighting-editor&gt;&lt;/rr0-sighting-editor&gt;
&lt;rr0-sighting-editor src="sighting.json"&gt;&lt;/rr0-sighting-editor&gt;</code></pre>
    <p>Son canevas est une surface d'édition : <code>enableClickToPlay</code> y est désactivé, un
      clic sélectionne et déplace une forme au lieu de basculer la lecture. Ce que font les huit
      groupes de sa barre d'outils est sur <a href="/edit/">la page de l'éditeur</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Membre</th><th>Nature</th><th>Rôle</th></tr>
      <tr><td><code>ufoElement</code></td><td>propriété (lecture)</td><td>Donne accès au canevas, à la chronologie et aux réglages d'apparence</td></tr>
      <tr><td><code>appearance</code></td><td>propriété</td><td>L'allure de la prochaine forme dessinée : <code>{ presetId, color, transparency, haloScale, blur, brightness }</code>, <code>presetId</code> valant <code>"oval"</code> ou <code>"polygon"</code> et les autres étant les <a href="/docs/format/timeline/#what-was-seen">champs de forme</a> de même nom. Lui affecter un objet ne modifie que les champs fournis</td></tr>
      <tr><td><code>sightingchange</code></td><td>événement</td><td>Émis après chaque modification — le signal unique que l'enregistrement a changé</td></tr>
    </table>
    </div>
  </div>
</section>
`,
      es: `
<section class="band">
  <div class="wrap prose-wide">
    <p>Una escena (<code>&lt;rr0-scene&gt;</code>) más la barra de herramientas de edición. Ponlo en una página donde la gente deba poder
      describir o corregir una observación por sí misma.</p>
    <pre><code>&lt;rr0-sighting-editor&gt;&lt;/rr0-sighting-editor&gt;
&lt;rr0-sighting-editor src="sighting.json"&gt;&lt;/rr0-sighting-editor&gt;</code></pre>
    <p>Su lienzo es una superficie de edición, así que <code>enableClickToPlay</code> está desactivado ahí: un clic
      selecciona y arrastra una forma en lugar de alternar la reproducción. Lo que hacen los ocho grupos de su barra de herramientas
      está en <a href="/edit/">la página del propio editor</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Miembro</th><th>Tipo</th><th>Qué hace</th></tr>
      <tr><td><code>ufoElement</code></td><td>propiedad (lectura)</td><td>Da acceso al lienzo, a la línea de tiempo y al trabajo de apariencia</td></tr>
      <tr><td><code>appearance</code></td><td>propiedad</td><td>Cómo será la próxima forma dibujada: <code>{ presetId, color, transparency, haloScale, blur, brightness }</code>, siendo <code>presetId</code> <code>"oval"</code> o <code>"polygon"</code> y los demás los <a href="/docs/format/timeline/#what-was-seen">campos de forma</a> del mismo nombre. Asignarla solo toma los campos que le des</td></tr>
      <tr><td><code>sightingchange</code></td><td>evento</td><td>Se emite tras cada edición — la única señal de que la grabación ha cambiado</td></tr>
    </table>
    </div>
  </div>
</section>
`,
      it: `
<section class="band">
  <div class="wrap prose-wide">
    <p>Una scena (<code>&lt;rr0-scene&gt;</code>) più la barra degli strumenti di creazione. Mettilo in una pagina dove le persone devono poter
      descrivere o correggere un'osservazione da sé.</p>
    <pre><code>&lt;rr0-sighting-editor&gt;&lt;/rr0-sighting-editor&gt;
&lt;rr0-sighting-editor src="sighting.json"&gt;&lt;/rr0-sighting-editor&gt;</code></pre>
    <p>Il suo canvas è una superficie di modifica, quindi <code>enableClickToPlay</code> lì è disattivato: un clic
      seleziona e trascina una forma invece di avviare o fermare la riproduzione. Cosa fanno gli otto gruppi della sua barra degli strumenti
      è spiegato nella <a href="/edit/">pagina dell'editor</a>.</p>
    <div class="table-scroll">
    <table>
      <tr><th>Membro</th><th>Tipo</th><th>Cosa fa</th></tr>
      <tr><td><code>ufoElement</code></td><td>proprietà (lettura)</td><td>Dà accesso al canvas, alla cronologia e al lavoro sull'aspetto</td></tr>
      <tr><td><code>appearance</code></td><td>proprietà</td><td>L'aspetto che avrà la prossima forma disegnata: <code>{ presetId, color, transparency, haloScale, blur, brightness }</code>, dove <code>presetId</code> vale <code>"oval"</code> o <code>"polygon"</code> e gli altri sono i <a href="/docs/format/timeline/#what-was-seen">campi di forma</a> con lo stesso nome. Impostarla prende solo i campi che fornisci</td></tr>
      <tr><td><code>sightingchange</code></td><td>evento</td><td>Emesso dopo ogni modifica — l'unico segnale che la registrazione è cambiata</td></tr>
    </table>
    </div>
  </div>
</section>
`
    }
  }
]
