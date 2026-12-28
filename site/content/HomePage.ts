import { DemoCatalogue, demoPlayUrl, type Demo } from "./DemoCatalogue.js"
import type { PageMeta, SiteLanguage, SitePage } from "../SitePage.js"

/** The front page: what you can do with it, one carousel of live reconstructions, and why it is
 * built the way it is. */
export class HomePage implements SitePage {

  readonly meta: PageMeta = {
    slug: "",
    navLabel: { en: "Home", fr: "Accueil", es: "Inicio", it: "Home" },
    title: {
      en: "Understand what the witness saw",
      fr: "Comprendre ce que le témoin a vu",
      es: "Comprender lo que vio el testigo",
      it: "Comprendere ciò che ha visto il testimone"
    },
    description: {
      en: "UFO@home is a free, open-source tool that replays a UFO sighting as its witness described it — "
        + "the shape, its movement, and the real sky of that date, time and place.",
      fr: "UFO@home est un outil libre qui rejoue une observation d'ovni telle que son témoin l'a décrite — "
        + "la forme, son mouvement, et le ciel réel de cette date, de cette heure et de ce lieu.",
      es: "UFO@home es una herramienta libre y de código abierto que reproduce un avistamiento ovni tal como lo describió su testigo — "
        + "la forma, su movimiento y el cielo real de esa fecha, esa hora y ese lugar.",
      it: "UFO@home è uno strumento libero e open source che riproduce un avvistamento UFO così come l'ha descritto il suo testimone — "
        + "la forma, il suo movimento e il cielo reale di quella data, di quell'ora e di quel luogo."
    },
    modules: ["/lib/rr0-sighting.mjs"]
  }

  // Lead with a mix of motion, lighting and different viewpoints. The rest keep their catalogue order.
  private static readonly featured = ["chelyabinsk", "valensole", "csg2", "storm", "concorde-1976", "socorro", "reentry"]

  private static rank(id: string): number {
    const index = HomePage.featured.indexOf(id)
    return index < 0 ? HomePage.featured.length : index
  }

  private readonly demos: Demo[]

  constructor(catalogue = new DemoCatalogue()) {
    this.demos = [...catalogue.demos].sort((a, b) => HomePage.rank(a.id) - HomePage.rank(b.id))
  }

  /**
   * The carousel: plays each reconstruction through, then moves to the next.
   *
   * Auto-advance yields to the reader. Any click, key or touch inside the player means they are looking at
   * THIS one — advancing out from under someone who just paused a scene to examine it would be the
   * worst thing this page could do — so the sequence stops and the arrows become theirs. It picks
   * itself up again after a while of nothing happening, or as soon as the recording they were
   * watching runs to its end: a reader who pressed play on one wants the next one after it, not a
   * frozen last frame for a minute (a recording no longer loops by default).
   */
  script(language: SiteLanguage): string {
    const slides = JSON.stringify(this.demos.map(demo => ({
      src: demo.playSrc ?? demo.src,
      observer: demo.playSrc ? demo.observerSrc ?? demo.src : undefined,
      observation: demo.showObservation ? demo.openEvents : undefined,
      interpretation: demo.readingSrc,
      preview: demo.preview,
      // The title is the way into the whole of it: its case where it has one, else the observation, as on the demos' own page.
      href: demoPlayUrl(demo),
      title: demo.title[language],
      blurb: demo.blurb[language]
    })))
    return `const slides = ${slides}
// A recording as long as Valensole's four and a half minutes would hold the carousel for as long
// as the rest of the page put together, so a slide moves on at its own end OR at this, whichever
// comes first. Long enough to see what a sky is doing, short enough that nobody waits for it.
const MAX_SLIDE_MS = 25000
const LEAD_IN_MS = 6000
// How long the carousel stays out of the way after the reader has touched it.
const RESUME_MS = 60000
const stage = document.getElementById("hero-stage")
const caption = document.getElementById("hero-caption")
const title = document.getElementById("hero-title")
const picker = document.getElementById("hero-picker")
const position = document.getElementById("hero-position")
for (const [at, slide] of slides.entries()) {
  picker.add(new Option((at + 1) + ". " + slide.title, String(at)))
}
const carousel = document.getElementById("hero-carousel")

let index = 0
let auto = true
let loading = false
let slideTimer
let resumeTimer
// Whether the stage is in the reader's viewport — see the witness below.
let inView = true
let onScreen = true
const film = document.getElementById("method-film")
const video = film.querySelector("video")

const ufo = () => stage.scene?.ufoElement

// Wait for a real playback tick, not the initial seek. Only prepare one recording, without
// a second 3D renderer competing for the current frame.
const preloadNext = () => {
  const player = ufo()
  if (!onScreen || document.hidden || player?.playbackState !== "playing") return
  player.removeEventListener("timeupdate", preloadNext)
  const next = slides[(index + 1) % slides.length]
  if (!navigator.connection?.saveData) stage.preloadFromSrc?.(next.src, undefined, next.observer, next.interpretation)
}

// Cut on the recording clock, including after a visibility pause or a change of playback rate.
// Let the current tick finish before replacing the scene it is drawing.
const finishPreview = () => {
  const player = ufo()
  const slide = slides[index]
  if (!auto || !onScreen || loading || player.playbackState !== "playing" || player.currentTime < slide.preview.end * 1000) return
  queueMicrotask(() => {
    if (auto && onScreen && !loading && slides[index] === slide) show(index + 1)
  })
}

const armSlideTimer = () => {
  clearTimeout(slideTimer)
  if (auto && onScreen && !loading && ufo()?.playbackState === "playing") slideTimer = setTimeout(() => { if (auto) show(index + 1) }, MAX_SLIDE_MS)
}

const show = async next => {
  index = (next + slides.length) % slides.length
  const slide = slides[index]
  title.href = slide.href
  title.textContent = slide.title + (slide.preview?.speed ? " (×" + slide.preview.speed + ")" : "")
  caption.textContent = slide.blurb
  position.textContent = (index + 1) + " / " + slides.length
  picker.selectedIndex = index
  clearTimeout(slideTimer)
  // A case fetches several recordings. Never let a slower response replace a more recent choice.
  if (loading) return
  loading = true
  ufo()?.removeEventListener("timeupdate", preloadNext)
  ufo()?.removeEventListener("timeupdate", finishPreview)
  ufo()?.removeEventListener("playbackchange", armSlideTimer)
  try {
    // Set the selection during the request so it cannot change the outgoing case.
    if (slide.preview) stage.setAttribute("start-time", String(slide.preview.start))
    else stage.removeAttribute("start-time")
    const arrival = stage.loadFromSrc(slide.src)
    if (slide.observer) stage.setAttribute("observer", slide.observer)
    else stage.removeAttribute("observer")
    const view = slide.observation ?? slide.interpretation
    if (view) stage.setAttribute("interpretation", view)
    else stage.removeAttribute("interpretation")
    // Loading holds the clock silently. Pausing before the hold would flash the pause icon.
    ufo()?.pause()
    await arrival
    if (slides[index] !== slide) return
    const player = ufo()
    if (player) {
      // Looping would mean this slide never ends, and the sequence never moves.
      player.autoReplayEnabled = false
      // Nobody asked for these recordings one by one: the controls come with a touch, not with each start.
      player.quietControls = true
      player.viewingSpeed = auto ? slide.preview?.speed ?? 1 : 1
      if (!auto) title.textContent = slide.title
      // Explicit cuts can start at zero. Other long recordings open just before their cover moment.
      const highlight = (stage.sightingData?.summaryTime ?? 0) * 1000
      if (slide.preview) {
        const start = slide.preview.start * 1000
        if (player.currentTime !== start) player.currentTime = start
        player.addEventListener("timeupdate", finishPreview)
      } else if (player.seekableDuration > MAX_SLIDE_MS && highlight > LEAD_IN_MS && highlight <= player.seekableDuration) {
        player.currentTime = highlight - LEAD_IN_MS
      }
      player.addEventListener("timeupdate", preloadNext)
      // A loaded file may still wait for terrain, the sky and its first draw.
      // Count the preview only once the renderer releases the playback clock.
      player.addEventListener("playbackchange", armSlideTimer)
      if (onScreen) player.play()
    }
  } catch {
    // A demo that will not load must not stop the carousel — move on.
    if (auto && onScreen) slideTimer = setTimeout(() => show(index + 1), 1000)
    return
  } finally {
    loading = false
    if (slides[index] !== slide) show(index)
  }
  armSlideTimer()
}

// The stage plays only while the reader can see it. A scene nobody is looking at still asks the
// graphics card for its clouds sixty times a second, and that is what made the rest of this page
// stutter under the reader's own scroll. Out of view it pauses where it stands and the sequence
// holds; back in view it picks the same slide up — unless the reader had stopped it themselves.
// A modal covers the stage without changing its intersection with the viewport.
const syncStage = () => {
  onScreen = inView && !film.open && !document.hidden
  const player = ufo()
  if (!onScreen) {
    clearTimeout(slideTimer)
    player?.pause()
  } else if (auto && !loading) {
    if (player && player.playbackState !== "playing") player.play()
    armSlideTimer()
  }
}
new IntersectionObserver(entries => {
  inView = entries[entries.length - 1].isIntersecting
  syncStage()
}, { threshold: 0.05 }).observe(stage)
document.addEventListener("visibilitychange", syncStage)

// The links also work before the player module loads, taking readers to the same film in the guide.
let resumeManual = false
for (const link of document.querySelectorAll('[aria-controls="method-film"]')) {
  link.addEventListener("click", event => {
    if (!film.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    resumeManual = !auto && ufo()?.playbackState === "playing"
    clearTimeout(resumeTimer)
    film.showModal()
    syncStage()
    if (!video.src) video.src = video.dataset.src
    video.play().catch(() => {}) // The native controls remain available if playback is blocked.
  })
}
film.querySelector("button").addEventListener("click", () => film.close())
film.addEventListener("click", event => {
  if (event.target === film) film.close()
})
film.addEventListener("close", () => {
  video.pause()
  syncStage()
  if (!auto) {
    if (resumeManual && onScreen && !loading) ufo()?.play()
    takeOver()
  }
})
window.addEventListener("pagehide", () => video.pause())

// Fired by the recording running off its own end, and composed, so it crosses the element's shadow
// roots to reach this page.
// Whoever started it: once the recording is over there is nothing left to examine, so the sequence
// takes over again rather than leaving the reader on a stopped last frame.
stage.addEventListener("ended", () => {
  if (!onScreen || loading) return
  clearTimeout(resumeTimer)
  auto = true
  show(index + 1)
})

const takeOver = () => {
  auto = false
  const player = ufo()
  if (player) player.viewingSpeed = 1
  title.textContent = slides[index].title
  clearTimeout(slideTimer)
  clearTimeout(resumeTimer)
  resumeTimer = setTimeout(() => {
    auto = true
    if (onScreen) show(index + 1)
  }, RESUME_MS)
}

for (const type of ["pointerdown", "keydown", "touchstart"]) {
  stage.addEventListener(type, takeOver, { passive: true })
}

const selectPreview = next => {
  clearTimeout(resumeTimer)
  auto = true
  show(next)
}
for (const button of carousel.querySelectorAll("[data-step]")) {
  button.addEventListener("click", () => {
    // An arrow needs feedback now, even while a previous choice is still arriving.
    stage.scene?.requestImmediateLoader?.()
    selectPreview(index + Number(button.dataset.step))
  })
}
picker.addEventListener("change", () => selectPreview(picker.selectedIndex))

show(0)`
  }

  render(language: SiteLanguage): string {
    const choose = { en: "Choose a reconstruction", fr: "Choisir une reconstitution", es: "Elegir una reconstrucción", it: "Scegli una ricostruzione" }[language]
    const carousel = `${this.actions(language)}
    <div class="carousel" id="hero-carousel">
      <div class="stage">
        <div class="carousel-heading">
          <a id="hero-title" href="${demoPlayUrl(this.demos[0])}">${this.demos[0].title[language]}</a>
          <label class="carousel-picker" title="${choose}">
            <span id="hero-position" aria-hidden="true">1 / ${this.demos.length}</span>
            <select id="hero-picker" aria-label="${choose}"></select>
          </label>
        </div>
        <div class="carousel-viewport">
          <rr0-sighting id="hero-stage" case-named no-poster></rr0-sighting>
          <button class="carousel-nav is-prev" type="button" data-step="-1" aria-label="${({ en: "Previous", fr: "Précédente", es: "Anterior", it: "Precedente" })[language]}"></button>
          <button class="carousel-nav is-next" type="button" data-step="1" aria-label="${({ en: "Next", fr: "Suivante", es: "Siguiente", it: "Successiva" })[language]}"></button>
        </div>
        <p class="stage-caption" id="hero-caption">${this.demos[0].blurb[language]}</p>
      </div>
    </div>`
    switch (language) {
      case "fr": return this.fr(carousel)
      case "es": return this.es(carousel)
      case "it": return this.it(carousel)
      default: return this.en(carousel)
    }
  }

  /** Where to go from here: under the horizon, for the head to be as tall as the other sections' (see .hero in style.css). */
  private actions(language: SiteLanguage): string {
    const t = this.words(language)
    return `
    <div class="hero-actions">
      <a class="btn btn-primary" href="/docs/method/" aria-haspopup="dialog" aria-controls="method-film">${HomePage.PLAY} ${t.watch}</a>
      <a class="btn" href="/edit/">${t.edit}</a>
      <a class="more-demos" href="/demos/">${t.demos} <span aria-hidden="true">→</span></a>
    </div>`
  }

  private static readonly PLAY = `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path fill="currentColor" d="M5 4a1.5 1.5 0 0 1 2.26-1.3l14 8a1.5 1.5 0 0 1 0 2.6l-14 8A1.5 1.5 0 0 1 5 20Z"/>
    </svg>`

  private words(language: SiteLanguage) {
    return {
      en: {
        eyebrow: "Free software · embeddable anywhere",
        edit: "Reconstruct a sighting",
        intro: "Reconstruct the sighting in the real world, and compare the attempts to explain it.",
        watch: "Watch the method in action",
        demos: "Explore demos",
        title: "From a 2D sighting to 3D readings",
        more: "Explore the method",
        example: "Try the Silly-le-Long case",
        close: "Close",
        label: "English",
        duration: "5:18"
      },
      fr: {
        eyebrow: "Logiciel libre · intégrable partout",
        edit: "Reconstituer une observation",
        intro: "Reconstituer l'observation dans le monde réel, et comparer ses tentatives d'explications.",
        watch: "Découvrir la méthode en vidéo",
        demos: "Voir les démos",
        title: "De l’observation 2D aux lectures 3D",
        more: "Approfondir la méthodologie",
        example: "Essayer sur le cas de Silly-le-Long",
        close: "Fermer",
        label: "Français",
        duration: "5:13"
      },
      es: {
        eyebrow: "Software libre · integrable en cualquier sitio",
        edit: "Reconstruye un avistamiento",
        intro: "Reconstruir la observación en el mundo real y comparar los intentos de explicarla.",
        watch: "Ver el método en vídeo",
        demos: "Ver ejemplos",
        title: "De la observación en 2D a las lecturas en 3D",
        more: "Conocer el método en detalle",
        example: "Probar con el caso de Silly-le-Long",
        close: "Cerrar",
        label: "Español",
        duration: "5:41"
      },
      it: {
        eyebrow: "Software libero · integrabile ovunque",
        edit: "Ricostruisci un avvistamento",
        intro: "Ricostruire l'osservazione nel mondo reale e confrontare i tentativi di spiegarla.",
        watch: "Scopri il metodo in video",
        demos: "Guarda gli esempi",
        title: "Dall’osservazione 2D alle letture 3D",
        more: "Approfondisci il metodo",
        example: "Prova con il caso di Silly-le-Long",
        close: "Chiudi",
        label: "Italiano",
        duration: "6:04"
      }
    }[language]
  }

  private hero(language: SiteLanguage): string {
    const t = this.words(language)
    const film = `/method/method-${language}`
    return `
<section class="band hero">
  <div class="wrap method-layout">
    <div class="method-copy">
      <p class="eyebrow">${t.eyebrow}</p>
      <h1>${this.meta.title[language]}.</h1>
      <p class="lede">${t.intro}</p>
    </div>
    <a class="method-still" href="/docs/method/" aria-label="${t.watch}" aria-haspopup="dialog" aria-controls="method-film" tabindex="-1">
      <img src="${film}.jpg" width="960" height="540" alt=""/>
      <span class="play-icon">${HomePage.PLAY}</span><span class="duration">${t.duration}</span>
    </a>
  </div>
</section>
<dialog id="method-film" aria-labelledby="film-title">
  <div class="film-header">
    <p id="film-title">${t.title}</p>
    <button autofocus aria-label="${t.close}" type="button">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M6 6l12 12M6 18L18 6"/>
      </svg>
    </button>
  </div>
  <video controls playsinline preload="none" width="960" height="540" data-src="${film}.mp4" poster="${film}.jpg" aria-labelledby="film-title">
    <track kind="captions" src="${film}.vtt" srclang="${language}" label="${t.label}">
  </video>
  <div class="film-links">
    <a href="/docs/method/">${t.more} <span aria-hidden="true">→</span></a>
    <a href="/play/?file=https://ufoathome.org/demo-data/case-silly-le-long.json">${t.example} <span aria-hidden="true">→</span></a>
  </div>
</dialog>`
  }

  private en(carousel: string): string {
    return `
${this.hero("en")}

<section class="band">
  <div class="wrap">
${carousel}
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Two uses</h2>
    <div class="uses">
      <a class="use" href="/edit/">
        <h3>Reconstruct a sighting</h3>
        <p>From what the witness said, draw what they saw and record how it moved, then say when and where: the sky of that
          moment appears behind it, along with the weather that was on record. What you get is a file that is yours; there is no account and nothing is
          uploaded.</p>
      </a>
      <a class="use" href="/docs/">
        <h3>Put it on your own site</h3>
        <p>Two lines of HTML place a reconstruction in an article, a case file or a report — your
          recording, on your host, under your name. No framework, no build step, no dependency on
          this site once you hold the files. Use it, change it, redistribute it, fork it.</p>
      </a>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Two principles</h2>

    <div class="principle">
      <h3>Contextualise</h3>
      <p class="lede prose-wide">First, what can be checked. Reproduce the checkable
        conditions of that place and that moment as faithfully as they can be reproduced, and the
        scene answers back: here is an explanation that fits what was really overhead, and here is
        one this sky has just ruled out. The witness supplies the phenomenon; nothing else is left
        to memory.</p>
      <div class="cards">
        <a class="card" href="/context/sky/">
          <h4>The sky</h4>
          <p>Sun, Moon and its phase, planets, stars, the Milky Way and the zodiacal light, placed by
            ephemeris for that instant and that place. What is drawn stops where the eye that was
            looking stopped — and where the data itself stops, the tool says so rather than drawing a
            sky emptier than the night was. Point at any of it and it names itself.</p>
        </a>
        <a class="card" href="/context/space/">
          <h4>What else was up there</h4>
          <p>Comets, novae and supernovae, meteor showers, satellites — each drawn only if it could have been visible from
            there, then. Being lit is not the same as being seen, and the Earth's shadow settles that
            one.</p>
        </a>
        <a class="card" href="/context/ice/">
          <h4>Ice and water</h4>
          <p>Haloes, sundogs, pillars, tangent and circumzenithal arcs, rainbows and moonbows. Not one
            of those angles is stored: they come out of ice's refractive index and the shape of a
            drop, which is what keeps the whole display consistent with the Sun that made it.</p>
        </a>
        <a class="card" href="/context/weather/">
          <h4>The weather that day</h4>
          <p>Cloud, rain, snow, storms and wind, read from a worldwide hourly reanalysis going back to
            1940 and keyframed along the sighting. Clouds form separate metre-based layers with
            their own type, thickness, size, density and motion; individual volumes can be moved to
            test whether they really hide the phenomenon. The exact query stays checkable.</p>
        </a>
        <a class="card" href="/context/ground/">
          <h4>The ground</h4>
          <p>Real relief and aerial imagery around the witness, and the decor that got in the way:
            buildings, trees, streetlights, vehicles, windows, other witnesses. How high they stood is
            looked up from where they stood, and nobody can be placed under the ground.</p>
        </a>
        <a class="card" href="/context/instrument/">
          <h4>The instrument</h4>
          <p>An eye is not a lens, and the device decides the picture: only the settings it could
            really have had are offered, one that did not exist yet is flagged against the date, and
            it — not the witness — sets how faint a thing could be recorded at all. Which is why so
            many “the sky was full of stars” accounts come with an empty black photograph.</p>
        </a>
        <a class="card" href="/context/pictures/">
          <h4>A picture of the place</h4>
          <p>Everything the scene draws is computed, and nothing tells a faithful reconstruction from
            a plausible one. A photograph of the same place does: laid over the render at any
            opacity, lined up on two or three landmarks, it shows every tree the relief did not know
            — and hands back the heading the witness actually faced, as a measurement.</p>
        </a>
      </div>
      <p class="small">Every source is named where its data is reported, and can be swapped for
        another — the picker <em>is</em> the credit. Where each one comes from, what it gives and
        where it stops: <a href="/context/">check what the scene claims</a>. What is still missing is
        on <a href="/roadmap/">the roadmap</a>.</p>
      </div>

    <div class="principle">
      <h3>Bound the hypotheses</h3>
      <p class="lede prose-wide">The <a href="/docs/method/">2D then 3D method</a> separates the sighting from the explanations proposed for it. Each reading must fit the known facts and reproduce what the witness describes.</p>
      <div class="prose-wide">
        <p>A witness might say the phenomenon covered a thumbnail at arm’s length. Draw that apparent size in their field of view. If it passed behind a building at a known distance, the building gives a lower bound on its distance.</p>
        <p>Keep the witness’s own interpretation as the first reading if they offer one. Try other explanations in the same scene, from an aircraft on approach to a reflection in a window. Compare each with the original sighting from the witness’s viewpoint.</p>
        <p>Which is why a case with several witnesses is several recordings, not one. Each states
          what one person saw from where they stood, and a reconstruction can step from one to the
          other — the reader through a picker, the author by placing the others in the scene and
          opening their accounts from there. Two people a hundred metres apart did not see the same
          thing, and <a href="/docs/format/#several-observers-the-case">the format</a> is built so that the difference has somewhere to live.</p>
      </div>
    </div>
    </div>
  </section>
  `
    }

    private fr(carousel: string): string {
      return `
  ${this.hero("fr")}

  <section class="band">
    <div class="wrap">
  ${carousel}
    </div>
  </section>

  <section class="band">
    <div class="wrap">
      <h2>Deux usages</h2>
      <div class="uses">
        <a class="use" href="/edit/">
          <h3>Reconstituer une observation</h3>
          <p>À partir de ce que le témoin a dit, dessinez ce qu'il a vu, enregistrez son mouvement, puis dites quand et où : le
            ciel de cet instant apparaît derrière, avec la météo qui était relevée. Ce que vous obtenez est un fichier qui est le vôtre : il
            n'y a pas de compte, et rien n'est téléversé.</p>
        </a>
        <a class="use" href="/docs/">
          <h3>L'intégrer à votre site</h3>
          <p>Deux lignes de HTML posent une reconstitution dans un article, un dossier ou un rapport —
            votre enregistrement, sur votre hébergement, sous votre nom. Aucun <i lang="en">framework</i>,
            aucune compilation, aucune dépendance à ce site dès lors que vous avez les fichiers.
            Utilisez-le, modifiez-le, redistribuez-le, forkez-le.</p>
        </a>
      </div>
    </div>
  </section>

  <section class="band">
    <div class="wrap">
      <h2>Deux principes</h2>

      <div class="principle">
        <h3>Contextualiser</h3>
        <p class="lede prose-wide">D'abord, ce qui se vérifie. Reproduire aussi fidèlement
          que possible les conditions vérifiables de ce lieu et de cet instant, et la scène répond :
          voici une explication qui s'accorde à ce qui était réellement là-haut, et voici celle que ce
          ciel vient d'exclure. Le témoin fournit le phénomène ; rien d'autre n'est laissé à la
          mémoire.</p>
      <div class="cards">
        <a class="card" href="/context/sky/">
          <h4>Le ciel</h4>
          <p>Soleil, Lune et sa phase, planètes, étoiles, Voie lactée et lumière zodiacale, placés par
            éphémérides pour cet instant et ce lieu. Ce qui est dessiné s'arrête où s'arrêtait l'œil
            qui regardait — et là où c'est la donnée qui s'arrête, l'outil le dit plutôt que de
            dessiner un ciel plus vide que ne l'était la nuit. Pointez n'importe quoi et cela se
            nomme.</p>
        </a>
        <a class="card" href="/context/space/">
          <h4>Ce qu'il y avait d'autre là-haut</h4>
          <p>Comètes, novae et supernovae, pluies de météores, satellites — chacun n'est dessiné que s'il pouvait être vu
            de là, à ce moment-là. Être éclairé n'est pas être vu, et c'est l'ombre de la Terre qui
            tranche.</p>
        </a>
        <a class="card" href="/context/ice/">
          <h4>La glace et l'eau</h4>
          <p>Halos, parhélies, piliers, arcs tangents et circumzénithaux, arcs-en-ciel et arcs
            lunaires. Aucun de ces angles n'est stocké : ils sortent de l'indice de réfraction de la
            glace et de la forme d'une goutte, ce qui garde tout le cortège cohérent avec le Soleil
            qui l'a fait.</p>
        </a>
        <a class="card" href="/context/weather/">
          <h4>La météo de ce jour-là</h4>
          <p>Nuages, pluie, neige, orages et vent, lus dans une réanalyse mondiale et horaire qui
            remonte à 1940 et keyframés le long de l'observation. Les nuages forment des couches
            métriques distinctes avec leurs propres type, épaisseur, taille, densité et mouvement ;
            des volumes individuels peuvent être déplacés pour vérifier s'ils masquent réellement le
            phénomène. La requête exacte reste vérifiable.</p>
        </a>
        <a class="card" href="/context/ground/">
          <h4>Le sol</h4>
          <p>Relief réel et imagerie aérienne autour du témoin, et le décor qui s'est interposé :
            bâtiments, arbres, lampadaires, véhicules, vitrages, autres témoins. À quelle hauteur il
            se tenait se relève d'où il se tenait, et on ne peut placer personne sous le sol.</p>
        </a>
        <a class="card" href="/context/instrument/">
          <h4>L'instrument</h4>
          <p>Un œil n'est pas un objectif, et c'est l'appareil qui décide de l'image : seuls les
            réglages qu'il pouvait réellement avoir sont proposés, un appareil qui n'existait pas
            encore est signalé face à la date, et c'est lui — non le témoin — qui fixe ce qui pouvait
            être enregistré. D'où tant de récits de « ciel plein d'étoiles » accompagnés d'une
            photographie noire et vide.</p>
        </a>
        <a class="card" href="/context/pictures/">
          <h4>Une photo des lieux</h4>
          <p>Tout ce que la scène dessine est calculé, et rien ne distingue une reconstitution fidèle
            d'une reconstitution vraisemblable. Une photo du même endroit, si : posée sur le rendu à
            l'opacité qu'on veut, recalée sur deux ou trois repères, elle montre chaque arbre que le
            relief ignorait — et rend le cap que le témoin avait réellement, comme une mesure.</p>
        </a>
      </div>
      <p class="small">Chaque source est nommée là où sa donnée est rapportée, et peut être
        remplacée par une autre — le sélecteur <em>est</em> le crédit. D'où vient chacune, ce qu'elle
        donne et où elle s'arrête : <a href="/context/">vérifier ce que la scène affirme</a>. Ce qui
        manque encore est sur <a href="/roadmap/">la page des futures évolutions</a>.</p>
      </div>

      <div class="principle">
        <h3>Borner les hypothèses</h3>
        <p class="lede prose-wide">La <a href="/docs/method/">méthode « 2D puis 3D »</a> distingue l’observation des explications proposées. Chaque lecture doit s’accorder avec les faits connus et reproduire ce que décrit le témoin.</p>
      <div class="prose-wide">
        <p>« Ça couvrait l’ongle de mon pouce à bout de bras. » On dessine cette taille apparente dans le champ de vision du témoin. Si le phénomène est passé derrière un bâtiment situé à une distance connue, on dispose aussi d’une distance minimale.</p>
        <p>Si le témoin propose une interprétation, on la conserve comme première lecture. On peut en essayer d’autres dans la même scène, de l’avion en approche au reflet sur une vitre. On revient à la place du témoin pour comparer chacune à l’observation d’origine.</p>
        <p>C'est pourquoi un dossier à plusieurs témoins fait plusieurs enregistrements, et non un
          seul. Chacun énonce ce qu'une personne a vu d'où elle se tenait, et une reconstitution
          permet de passer de l'un à l'autre — le lecteur par un sélecteur, l'auteur en plaçant les
          autres dans la scène et en ouvrant leur récit depuis là. Deux personnes à cent mètres l'une
          de l'autre n'ont pas vu la même chose, et <a href="/docs/format/#several-observers-the-case">le format</a> est fait pour que cette différence ait
          où se loger.</p>
        </div>
      </div>
    </div>
  </section>
  `
    }

  private es(carousel: string): string {
    return `
${this.hero("es")}

<section class="band">
  <div class="wrap">
${carousel}
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Dos usos</h2>
    <div class="uses">
      <a class="use" href="/edit/">
        <h3>Reconstruye un avistamiento</h3>
        <p>A partir de lo que dijo el testigo, dibuja lo que vio y registra cómo se movió, luego di cuándo y dónde: el cielo de
          ese momento aparece detrás, junto con el tiempo que quedó registrado. Lo que obtienes es un archivo que es tuyo: no hay cuenta y no se sube
          nada.</p>
      </a>
      <a class="use" href="/docs/">
        <h3>Ponlo en tu propio sitio</h3>
        <p>Dos líneas de HTML colocan una reconstrucción en un artículo, un expediente o un informe —
          tu grabación, en tu alojamiento, con tu nombre. Sin <i lang="en">framework</i>, sin paso de
          compilación, sin depender de este sitio una vez que tienes los archivos. Úsalo, modifícalo,
          redistribúyelo, haz un fork.</p>
      </a>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Dos principios</h2>

    <div class="principle">
      <h3>Contextualizar</h3>
      <p class="lede prose-wide">Primero, lo que se puede comprobar. Reproducir las condiciones
        comprobables de ese lugar y ese momento tan fielmente como se puedan reproducir, y la escena
        responde: esta es una explicación que encaja con lo que había realmente en lo alto, y esta
        otra la acaba de descartar este cielo. El testigo aporta el fenómeno; nada más se deja a la
        memoria.</p>
      <div class="cards">
        <a class="card" href="/context/sky/">
          <h4>El cielo</h4>
          <p>Sol, Luna y su fase, planetas, estrellas, la Vía Láctea y la luz zodiacal, situados por
            efemérides para ese instante y ese lugar. Lo que se dibuja se detiene donde se detenía el
            ojo que miraba — y donde se detienen los propios datos, la herramienta lo dice en lugar de
            dibujar un cielo más vacío de lo que estaba la noche. Señala cualquier cosa y dirá su
            nombre.</p>
        </a>
        <a class="card" href="/context/space/">
          <h4>Qué más había allá arriba</h4>
          <p>Cometas, novas y supernovas, lluvias de meteoros, satélites — cada uno dibujado solo si pudo ser visible desde
            allí, en ese momento. Estar iluminado no es lo mismo que ser visto, y la sombra de la
            Tierra lo decide.</p>
        </a>
        <a class="card" href="/context/ice/">
          <h4>Hielo y agua</h4>
          <p>Halos, parhelios, pilares, arcos tangentes y circuncenitales, arcoíris y arcoíris
            lunares. Ninguno de esos ángulos está almacenado: salen del índice de refracción del hielo
            y de la forma de una gota, lo que mantiene todo el conjunto coherente con el Sol que lo
            produjo.</p>
        </a>
        <a class="card" href="/context/weather/">
          <h4>El tiempo de aquel día</h4>
          <p>Nubes, lluvia, nieve, tormentas y viento, leídos de un reanálisis mundial y horario que
            se remonta a 1940 y fijados en fotogramas clave a lo largo de la observación. Las nubes
            forman capas distintas, medidas en metros, con su propio tipo, espesor, tamaño, densidad y
            movimiento; los volúmenes individuales pueden moverse para comprobar si ocultan realmente
            el fenómeno. La consulta exacta sigue siendo comprobable.</p>
        </a>
        <a class="card" href="/context/ground/">
          <h4>El suelo</h4>
          <p>Relieve real e imágenes aéreas alrededor del testigo, y el decorado que se interpuso:
            edificios, árboles, farolas, vehículos, ventanas, otros testigos. A qué altura estaban se
            consulta desde donde estaban, y nadie puede quedar colocado bajo tierra.</p>
        </a>
        <a class="card" href="/context/instrument/">
          <h4>El instrumento</h4>
          <p>Un ojo no es un objetivo, y el aparato decide la imagen: solo se ofrecen los ajustes que
            realmente pudo tener, uno que aún no existía se señala frente a la fecha, y es él — no el
            testigo — quien fija lo débil que podía ser algo para quedar registrado. Por eso tantos
            relatos de «el cielo estaba lleno de estrellas» vienen con una fotografía negra y
            vacía.</p>
        </a>
        <a class="card" href="/context/pictures/">
          <h4>Una foto del lugar</h4>
          <p>Todo lo que dibuja la escena está calculado, y nada distingue una reconstrucción fiel de
            una verosímil. Una fotografía del mismo lugar sí: superpuesta al render con cualquier
            opacidad, alineada con dos o tres referencias, muestra cada árbol que el relieve no
            conocía — y devuelve el rumbo al que miraba realmente el testigo, como una medida.</p>
        </a>
      </div>
      <p class="small">Cada fuente se nombra allí donde se presentan sus datos, y puede sustituirse
        por otra — el selector <em>es</em> el crédito. De dónde viene cada una, qué aporta y dónde se
        detiene: <a href="/context/">comprueba lo que afirma la escena</a>. Lo que aún falta está en
        <a href="/roadmap/">la hoja de ruta</a>.</p>
      </div>

    <div class="principle">
      <h3>Acotar las hipótesis</h3>
      <p class="lede prose-wide">El <a href="/docs/method/">método «primero 2D y luego 3D»</a> distingue la observación de las explicaciones propuestas. Cada lectura debe concordar con los hechos conocidos y reproducir lo que describe el testigo.</p>
      <div class="prose-wide">
        <p>«Cubría la uña del pulgar con el brazo extendido». Se dibuja ese tamaño aparente en el campo visual del testigo. Si el fenómeno pasó detrás de un edificio situado a una distancia conocida, se obtiene también una distancia mínima.</p>
        <p>Si el testigo propone una interpretación, se conserva como primera lectura. Se pueden probar otras en la misma escena, desde un avión en aproximación hasta un reflejo en un cristal. Se vuelve al punto de vista del testigo para comparar cada una con la observación original.</p>
        <p>Por eso un caso con varios testigos son varias grabaciones, no una. Cada una expone lo que
          vio una persona desde donde estaba, y una reconstrucción permite pasar de una a otra — el
          lector mediante un selector, el autor colocando a los demás en la escena y abriendo sus
          testimonios desde allí. Dos personas a cien metros una de otra no vieron lo mismo, y <a href="/docs/format/#several-observers-the-case">el formato</a> está hecho para que esa diferencia tenga dónde vivir.</p>
      </div>
    </div>
    </div>
  </section>
  `
  }

  private it(carousel: string): string {
    return `
${this.hero("it")}

<section class="band">
  <div class="wrap">
${carousel}
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Due usi</h2>
    <div class="uses">
      <a class="use" href="/edit/">
        <h3>Ricostruisci un avvistamento</h3>
        <p>A partire da ciò che ha detto il testimone, disegna ciò che ha visto e registra come si è mosso, poi di' quando e dove:
          il cielo di quel momento compare dietro, insieme al meteo che era stato registrato. Ciò che ottieni è un file tuo: non c'è nessun account e non viene
          caricato nulla.</p>
      </a>
      <a class="use" href="/docs/">
        <h3>Mettilo sul tuo sito</h3>
        <p>Due righe di HTML collocano una ricostruzione in un articolo, in un fascicolo o in un
          rapporto — la tua registrazione, sul tuo hosting, a tuo nome. Nessun
          <i lang="en">framework</i>, nessuna fase di compilazione, nessuna dipendenza da questo sito
          una volta che hai i file. Usalo, modificalo, ridistribuiscilo, fanne un fork.</p>
      </a>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Due principi</h2>

    <div class="principle">
      <h3>Contestualizzare</h3>
      <p class="lede prose-wide">Prima di tutto, ciò che si può verificare. Riprodurre le condizioni
        verificabili di quel luogo e di quel momento con tutta la fedeltà possibile, e la scena
        risponde: ecco una spiegazione che si accorda con ciò che c'era davvero lassù, ed ecco una che
        questo cielo ha appena escluso. Il testimone fornisce il fenomeno; nient'altro è lasciato alla
        memoria.</p>
      <div class="cards">
        <a class="card" href="/context/sky/">
          <h4>Il cielo</h4>
          <p>Sole, Luna e la sua fase, pianeti, stelle, la Via Lattea e la luce zodiacale, collocati
            tramite effemeridi per quell'istante e quel luogo. Ciò che viene disegnato si ferma dove
            si fermava l'occhio che guardava — e dove si fermano i dati stessi, lo strumento lo dice
            invece di disegnare un cielo più vuoto di quanto fosse la notte. Indica qualsiasi cosa e
            ti dirà il suo nome.</p>
        </a>
        <a class="card" href="/context/space/">
          <h4>Cos'altro c'era lassù</h4>
          <p>Comete, novae e supernovae, sciami meteorici, satelliti — ciascuno disegnato solo se poteva essere visibile da
            lì, in quel momento. Essere illuminato non è la stessa cosa che essere visto, ed è l'ombra
            della Terra a deciderlo.</p>
        </a>
        <a class="card" href="/context/ice/">
          <h4>Ghiaccio e acqua</h4>
          <p>Aloni, pareli, colonne di luce, archi tangenti e circumzenitali, arcobaleni e arcobaleni
            lunari. Nessuno di quegli angoli è memorizzato: derivano dall'indice di rifrazione del
            ghiaccio e dalla forma di una goccia, ed è questo che mantiene l'intero fenomeno coerente
            con il Sole che lo ha prodotto.</p>
        </a>
        <a class="card" href="/context/weather/">
          <h4>Il meteo di quel giorno</h4>
          <p>Nuvole, pioggia, neve, temporali e vento, letti da una rianalisi mondiale oraria che
            risale al 1940 e fissati in fotogrammi chiave lungo l'osservazione. Le nuvole formano
            strati distinti, misurati in metri, ciascuno con il proprio tipo, spessore, dimensione,
            densità e movimento; i singoli volumi possono essere spostati per verificare se nascondono
            davvero il fenomeno. La richiesta esatta resta verificabile.</p>
        </a>
        <a class="card" href="/context/ground/">
          <h4>Il suolo</h4>
          <p>Rilievo reale e immagini aeree attorno al testimone, e gli elementi che si sono
            frapposti: edifici, alberi, lampioni, veicoli, finestre, altri testimoni. L'altezza a cui
            si trovavano viene ricavata dal punto in cui si trovavano, e nessuno può essere collocato
            sottoterra.</p>
        </a>
        <a class="card" href="/context/instrument/">
          <h4>Lo strumento</h4>
          <p>Un occhio non è un obiettivo, ed è l'apparecchio a decidere l'immagine: vengono proposte
            solo le impostazioni che poteva avere davvero, uno che ancora non esisteva viene segnalato
            rispetto alla data, ed è lui — non il testimone — a stabilire quanto debole potesse essere
            una cosa per venire registrata. Ecco perché tanti racconti di «il cielo era pieno di
            stelle» sono accompagnati da una fotografia nera e vuota.</p>
        </a>
        <a class="card" href="/context/pictures/">
          <h4>Una foto del luogo</h4>
          <p>Tutto ciò che la scena disegna è calcolato, e nulla distingue una ricostruzione fedele da
            una verosimile. Una fotografia dello stesso luogo sì: sovrapposta al rendering con
            qualsiasi opacità, allineata su due o tre punti di riferimento, mostra ogni albero che il
            rilievo non conosceva — e restituisce la direzione verso cui guardava davvero il
            testimone, come una misura.</p>
        </a>
      </div>
      <p class="small">Ogni fonte è nominata là dove i suoi dati vengono riportati, e può essere
        sostituita con un'altra — il selettore <em>è</em> il credito. Da dove viene ciascuna, cosa
        fornisce e dove si ferma: <a href="/context/">verifica ciò che la scena afferma</a>. Ciò che
        manca ancora è nella <a href="/roadmap/">tabella di marcia</a>.</p>
      </div>

    <div class="principle">
      <h3>Circoscrivere le ipotesi</h3>
      <p class="lede prose-wide">Il <a href="/docs/method/">metodo «prima 2D, poi 3D»</a> distingue l’osservazione dalle spiegazioni proposte. Ogni lettura deve concordare con i fatti noti e riprodurre ciò che il testimone descrive.</p>
      <div class="prose-wide">
        <p>«Copre l’unghia del pollice a braccio teso». Si disegna questa dimensione apparente nel campo visivo del testimone. Se il fenomeno è passato dietro un edificio a distanza nota, si ottiene anche una distanza minima.</p>
        <p>Se il testimone propone un’interpretazione, la si conserva come prima lettura. Si possono provarne altre nella stessa scena, da un aereo in avvicinamento a un riflesso su un vetro. Si torna al punto di vista del testimone per confrontarle con l’osservazione originale.</p>
        <p>Ecco perché un caso con più testimoni è fatto di più registrazioni, non di una sola.
          Ciascuna espone ciò che una persona ha visto dal punto in cui si trovava, e una ricostruzione
          permette di passare dall'una all'altra — il lettore tramite un selettore, l'autore
          collocando gli altri nella scena e aprendo da lì le loro testimonianze. Due persone a cento
          metri l'una dall'altra non hanno visto la stessa cosa, e <a href="/docs/format/#several-observers-the-case">il formato</a> è costruito perché quella differenza abbia un posto dove stare.</p>
      </div>
    </div>
    </div>
  </section>
  `
  }
}
