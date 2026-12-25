import { DemoCatalogue } from "./DemoCatalogue.js"
import { RecordingTitle } from "./RecordingTitle.js"
import { PlayUrl } from "./PlayUrl.js"
import type { PageMeta, SiteLanguage, SitePage } from "../SitePage.js"

/**
 * Replays any reconstruction, from a link or from the reader's own files.
 *
 * The page the `?file=` links point at — the convention ufoathome.org has carried since it was
 * a single page on rr0.org, and the one every published reconstruction's own "open it" link uses.
 */
export class PlayerPage implements SitePage {

  readonly meta: PageMeta = {
    slug: "play",
    navLabel: { en: "Player", fr: "Lecteur", es: "Reproductor", it: "Lettore" },
    title: {
      en: "Play any reconstruction",
      fr: "Rejouer n'importe quelle reconstitution",
      es: "Reproducir cualquier reconstrucción",
      it: "Riprodurre qualsiasi ricostruzione"
    },
    description: {
      en: "Open a reconstruction from a link, or from your own files. Nothing is uploaded — it is replayed "
        + "in your own browser, in the real sky of the date and place it states.",
      fr: "Ouvrez une reconstitution depuis un lien, ou depuis vos fichiers. Rien n'est téléversé : elle est "
        + "rejouée dans votre navigateur, sous le ciel réel de la date et du lieu qu'elle énonce.",
      es: "Abre una reconstrucción desde un enlace, o desde tus archivos. No se sube nada: se reproduce "
        + "en tu propio navegador, bajo el cielo real de la fecha y el lugar que indica.",
      it: "Apri una ricostruzione da un link, oppure dai tuoi file. Non viene caricato nulla: viene riprodotta "
        + "nel tuo browser, sotto il cielo reale della data e del luogo che indica."
    },
    modules: ["/lib/rr0-sighting.mjs"]
  }

  script(language: SiteLanguage): string {
    const demoTitles = JSON.stringify(RecordingTitle.demoTitles(language))
    const videos = new DemoCatalogue().demos.filter(demo => demo.videoSrc).map(demo => [demo.src, demo.videoSrc])
    const messages = JSON.stringify({
      noGraphics: ({
        en: "WebGL 2 is unavailable. Try another browser or check hardware acceleration.",
        fr: "WebGL 2 est indisponible. Essayez un autre navigateur ou vérifiez l’accélération graphique.",
        es: "WebGL 2 no está disponible. Prueba otro navegador o revisa la aceleración gráfica.",
        it: "WebGL 2 non è disponibile. Prova un altro browser o verifica l’accelerazione grafica."
      })[language],
      video: ({
        en: "Recorded video of this simulation. WebGL 2 is unavailable for live rendering.",
        fr: "Vidéo de la simulation. WebGL 2 est indisponible pour le rendu en temps réel.",
        es: "Vídeo de la simulación. WebGL 2 no está disponible para la representación en tiempo real.",
        it: "Video della simulazione. WebGL 2 non è disponibile per il rendering in tempo reale."
      })[language],
      playbackError: ({
        en: "The recording was downloaded but could not be played.",
        fr: "L’enregistrement a bien été téléchargé, mais le lecteur n’a pas pu le lire.",
        es: "La grabación se ha descargado, pero no se ha podido reproducir.",
        it: "La registrazione è stata scaricata, ma non è stato possibile riprodurla."
      })[language],
      loading: ({ en: "Loading…", fr: "Chargement…", es: "Cargando…", it: "Caricamento…" })[language],
      notFound: ({
        en: "Nothing could be loaded from that link. Check the address, and that you are online.",
        fr: "Rien n'a pu être chargé depuis ce lien. Vérifiez l'adresse, et que vous êtes connecté.",
        es: "No se ha podido cargar nada desde ese enlace. Comprueba la dirección, y que tienes conexión.",
        it: "Non è stato possibile caricare nulla da quel link. Controlla l'indirizzo, e di essere connesso."
      })[language],
      notAbsolute: ({
        en: "Give the whole address, starting with https://.",
        fr: "Donnez l'adresse complète, commençant par https://.",
        es: "Indica la dirección completa, que empiece por https://.",
        it: "Indica l'indirizzo completo, che inizi con https://."
      })[language],
      cors: ({
        en: "That address answers, but the browser is not allowed to read it from this page. The file is fine — its server needs to send the header \"Access-Control-Allow-Origin: *\" with it.",
        fr: "Cette adresse répond, mais le navigateur n'a pas le droit de la lire depuis cette page. Le fichier est bon : c'est son serveur qui doit envoyer l'en-tête « Access-Control-Allow-Origin: * » avec.",
        es: "Esa dirección responde, pero el navegador no tiene permiso para leerla desde esta página. El archivo está bien — es su servidor el que debe enviar con él la cabecera «Access-Control-Allow-Origin: *».",
        it: "Quell'indirizzo risponde, ma il browser non è autorizzato a leggerlo da questa pagina. Il file va bene — è il suo server che deve inviare insieme a esso l'intestazione «Access-Control-Allow-Origin: *»."
      })[language],
      badJson: ({
        en: "That text is not a valid reconstruction: ",
        fr: "Ce texte n'est pas une reconstitution valide : ",
        es: "Ese texto no es una reconstrucción válida: ",
        it: "Questo testo non è una ricostruzione valida: "
      })[language],
      playing: ({ en: "Playing {title}", fr: "Rejouer {title}", es: "Reproduciendo {title}", it: "In riproduzione: {title}" })[language],
      noRecording: ({
        en: "None of the chosen files is a .json: choose the recording, and with it the pictures or models it names.",
        fr: "Aucun fichier .json parmi ceux choisis : choisissez l'enregistrement, et avec lui les images ou modèles qu'il nomme.",
        es: "Ninguno de los archivos elegidos es un .json: elige la grabación, y con ella las imágenes o modelos que nombra.",
        it: "Nessuno dei file scelti è un .json: scegli la registrazione, e insieme a essa le immagini o i modelli che nomina."
      })[language],
      unresolved: ({
        en: "Named by the file but not chosen with it: ",
        fr: "Nommés par le fichier mais pas choisis avec lui : ",
        es: "Nombrados por el archivo pero no elegidos con él: ",
        it: "Nominati dal file ma non scelti insieme a esso: "
      })[language]
    })
    return `const messages = ${messages}
const demoTitles = ${demoTitles}
const demoVideos = new Map(${JSON.stringify(videos)})
let stage = document.getElementById("player-stage")

/* A case is read by <rr0-case>, an observation alone by <rr0-sighting>: the page mounts whichever the file asks for, keeping the id, the
   attributes the address set and the listeners put on it. Told apart by shape, as the elements tell them apart themselves: a case lists
   its events, a recording has none. */
const isCase = json => !!json && typeof json === "object" && Array.isArray(json.events) && !json.timeline
const asElement = name => {
  if (stage.tagName.toLowerCase() === name) return stage
  const next = document.createElement(name)
  next.id = stage.id
  for (const { name: attribute, value } of [...stage.attributes]) {
    if (attribute !== "id") next.setAttribute(attribute, value)
  }
  stage.replaceWith(next)
  stage = next
  listenToStage()
  return next
}
const stageBox = document.getElementById("player-stage-box")

/* Brings the simulation into view UNDER the sticky header, not behind it: scrolling it to the very top
   of the window left its first rows covered by the header — 88 px of it on a phone, where the header
   wraps onto two lines — so a link to a recording arrived on the text below with the top of the picture
   hidden. The header's real height is read, since it is not the same on every screen. */
const showStage = smooth => {
  const header = document.querySelector(".site-header")
  const covered = header && getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0
  stageBox.style.scrollMarginTop = (covered + 8) + "px"
  stageBox.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" })
}
const status = document.getElementById("player-status")
const description = document.getElementById("player-description")
const pageLanguage = ${JSON.stringify(language)}
const urlField = document.getElementById("player-url")
const urlForm = document.getElementById("player-url-form")
const heading = document.getElementById("player-heading")
const lede = document.getElementById("player-lede")
const filesField = document.getElementById("player-files")

const say = (text, kind) => {
  status.textContent = text ?? ""
  status.className = "player-status" + (kind ? " is-" + kind : "")
}

/* What to call the observation now on screen: see RecordingTitle. */
${RecordingTitle.SCRIPT}

/* What the address asks of the player: see PlayUrl. */
${PlayUrl.SCRIPT}

const announce = (sighting, source, fallbackTitle) => {
  const title = titleOf(sighting, source) || fallbackTitle
  if (!title) return
  const sentence = messages.playing.replace("{title}", title)
  heading.textContent = sentence + "."
  document.title = sentence + " — UFO@home"
  // The general subtitle describes what this PAGE is for. Once it is showing one particular
  // observation, the heading says which, and a sentence explaining that you may point the page at
  // something is describing a thing already done.
  lede.hidden = true
}

/**
 * What the recording says about itself, above the way into the editor.
 *
 * Read off the player rather than off the file this page fetched: a case with several witnesses is
 * a case.json, and each witness carries a description of their own, which has to follow the one the
 * reader picked. The page's own language first, then English, then whatever the recording has.
 * Plain text, cut into paragraphs on blank lines: a recording is data, not markup.
 */
const describe = (recording = stage.sightingData) => {
  const said = recording?.description
  const text = typeof said === "string" ? said
    : said ? (said[pageLanguage] ?? said.en ?? Object.values(said).find(Boolean)) : undefined
  description.replaceChildren(...(text ?? "").split(/\\n\\s*\\n/).map(part => part.trim()).filter(Boolean).map(part => {
    const paragraph = document.createElement("p")
    paragraph.textContent = part
    return paragraph
  }))
  // The chips carry it (their Summary box, opened on a click): not twice on the page.
  description.hidden = description.childElementCount === 0 || (stage.localName !== "div" && stage.hasAttribute("show-labels"))
}
/* The recording the player is showing, as its own address: on a case with several witnesses, the one picked. */
let shownSrc
/* Put on whichever element is mounted, and again on the next one (see asElement). */
const listenToStage = () => {
  stage.addEventListener("observerchange", event => {
    shownSrc = event.detail && event.detail.src ? event.detail.src : undefined
    describe()
  })
  /* A case says what is open whenever the reader changes it (an event opened or shut, another reading picked in a player): the page's
     address follows, so that the one in the bar reopens what is looked at, as the case's Share does (see CaseElement's openchange). */
  stage.addEventListener("openchange", event => {
    const events = event.detail && typeof event.detail.events === "string" ? event.detail.events : ""
    const next = new URL(location.href)
    if (events) next.searchParams.set("events", events)
    else next.searchParams.delete("events")
    if (event.detail && event.detail.analysis) next.searchParams.set("analysis", "1")
    else next.searchParams.delete("analysis")
    if (event.detail && event.detail.render === false) next.searchParams.set("render", "0")
    else next.searchParams.delete("render")
    if (next.href !== location.href) history.replaceState(null, "", next)
  })
}
listenToStage()

const reveal = (source, sighting, fallbackTitle) => {
  stageBox.hidden = false
  announce(sighting, source, fallbackTitle)
  describe(stage.localName === "div" ? sighting : undefined)
}


/**
 * Whether a cross-origin address answered at all.
 *
 * A browser rejects every kind of cross-origin failure with the same bare TypeError, on purpose —
 * telling them apart from script would leak whether a host exists. What CAN be established is
 * this: a second request in no-cors mode gets an unreadable reply, so its RESOLVING proves
 * something answered and the browser simply would not hand the bytes over. That is a CORS refusal,
 * which is worth saying because it is the one failure whose fix is on somebody else's server.
 */
const answeredButUnreadable = async url => {
  if (new URL(url, location.href).origin === location.origin) return false
  try {
    await fetch(url, { mode: "no-cors" })
    return true
  } catch {
    return false
  }
}

/* The player PLAYS what it has just been given: somebody who followed a link, typed an address or chose
   a file came to watch, not to hunt for the button. \`play=false\` in the page's own address turns that
   off, for a link meant to open the recording stopped. */
/* What the page's own address asks of the player: where the recording opens (\`d=\` a length of time from its start, \`t=\` a time said
   during the observation), which witness of a case opens first, and the options a shared link carries. See PlayUrl. */
for (const [name, value] of playAttributes(location.search)) stage.setAttribute(name, value)
const playsAtOnce = new URLSearchParams(location.search).get("play") !== "false"
const startPlaying = () => {
  if (playsAtOnce) stage.scene?.ufoElement?.play()
}

// A failed custom element upgrade can leave a sighting without a usable scene.
// Test WebGL only on that failure path so working players never need a second context.
const graphicsUnavailable = () => {
  if (stage.localName !== "rr0-sighting" || stage.scene?.ufoElement) return false
  const gl = document.createElement("canvas").getContext("webgl2")
  gl?.getExtension("WEBGL_lose_context")?.loseContext()
  return !gl
}

let watching
const showVideo = (source, sighting, seconds = 0, play = playsAtOnce) => {
  const url = new URL(source, location.href)
  const src = url.origin === location.origin && demoVideos.get(url.pathname)
  if (!src) {
    stageBox.hidden = true
    say(messages.noGraphics, "error")
    return
  }
  const holder = asElement("div")
  const video = document.createElement("video")
  video.controls = true
  video.muted = true
  video.playsInline = true
  video.autoplay = play
  const title = titleOf(sighting, source)
  video.setAttribute("aria-label", title)
  video.src = src
  if (seconds > 0) video.currentTime = seconds
  const note = document.createElement("p")
  note.className = "small"
  note.textContent = messages.video
  const link = document.createElement("a")
  link.href = src
  link.textContent = title
  video.addEventListener("error", () => note.replaceChildren(messages.playbackError + " ", link))
  holder.replaceChildren(video, note)
  reveal(source, sighting)
  say("")
}

const openUrl = async requested => {
  say(messages.loading)
  // Always a whole address (https://…): a bare name or a path of this site makes a link that works here only.
  if (!/^https?:[/][/]/i.test(requested)) {
    say(messages.notAbsolute, "error")
    return
  }
  const candidates = addressesOf(requested, location)
  let refused = false
  for (const candidate of candidates) {
    let response, sighting
    try {
      response = await fetch(candidate)
    } catch {
      refused ||= await answeredButUnreadable(candidate)
      continue
    }
    if (!response.ok) continue
    try {
      sighting = await response.json()
    } catch (error) {
      say(messages.badJson + error.message, "error")
      return
    }
    const source = new URL(candidate, location.href).href
    watching?.abort()
    const watch = new AbortController()
    watching = watch
    try {
      const player = asElement(isCase(sighting) ? "rr0-case" : "rr0-sighting")
      if (graphicsUnavailable()) {
        showVideo(source, sighting)
      } else {
        const scene = player.localName === "rr0-sighting" ? player.scene : undefined
        const canvas = scene?.shadowRoot?.getElementById("scene-canvas")
        let loaded = false
        canvas?.addEventListener("webglcontextlost", () => {
          watch.abort()
          showVideo(source, sighting, scene.ufoElement.currentTime / 1000, loaded ? scene.ufoElement.playRequested : playsAtOnce)
        }, { signal: watch.signal })
        await player.loadFromSrc(candidate)
        if (watch.signal.aborted) return
        reveal(source, sighting, requested)
        say("")
        startPlaying()
        loaded = true
      }
    } catch (error) {
      if (!watch.signal.aborted) {
        console.error(error)
        say(messages.playbackError, "error")
      }
      return
    }
    const next = new URL(location.href)
    next.searchParams.delete("sighting")
    next.searchParams.set("file", requested)
    history.replaceState(null, "", next)
    return
  }
  say(refused ? messages.cors : messages.notFound, "error")
}

urlForm.addEventListener("submit", event => {
  event.preventDefault()
  const value = urlField.value.trim()
  if (value) void openUrl(value)
})

/* Addresses made for the files last opened from disk, released when others are opened. */
let localUrls = []

/**
 * Plays a recording from the reader's own disk, with the pictures, models and sounds it names.
 *
 * A recording names those by address, and one relative to the file ("maffliers/photo.jpg") means
 * nothing once the text is in a page rather than at an address. So the files chosen with it are
 * matched by name to every such string in it, and each match is replaced by a local address for
 * that file: the whole reconstruction can then be checked before any of it is put online. Nothing
 * is uploaded.
 */
const openFiles = async files => {
  const recording = files.find(file => file.name.toLowerCase().endsWith(".json"))
  if (!recording) return say(messages.noRecording, "error")
  let sighting
  try {
    sighting = JSON.parse(await recording.text())
  } catch (error) {
    return say(messages.badJson + error.message, "error")
  }
  localUrls.forEach(url => URL.revokeObjectURL(url))
  localUrls = []
  const byName = new Map(files.filter(file => file !== recording).map(file => [file.name, file]))
  const unresolved = new Set()
  const relative = value => !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith("/")
  const withLocalFiles = value => {
    if (Array.isArray(value)) return value.map(withLocalFiles)
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, withLocalFiles(inner)]))
    }
    if (typeof value !== "string" || !relative(value) || !/\\.[a-z0-9]{2,5}$/i.test(value)) return value
    const file = byName.get(value.split("/").pop())
    if (!file) {
      if (/\\.(jpe?g|png|webp|gif|tiff?|glb|gltf|mp3|ogg|wav|m4a)$/i.test(value)) unresolved.add(value)
      return value
    }
    const url = URL.createObjectURL(file)
    localUrls.push(url)
    return url
  }
  const played = withLocalFiles(sighting)
  watching?.abort()
  const player = asElement("rr0-sighting")
  if (graphicsUnavailable()) return say(messages.noGraphics, "error")
  player.sightingData = played
  reveal(null, sighting, recording.name.replace(/\\.json$/i, ""))
  say(unresolved.size > 0 ? messages.unresolved + [...unresolved].join(", ") : "", unresolved.size > 0 ? "error" : undefined)
  showStage(true)
  startPlaying()
}

filesField.addEventListener("change", () => {
  const files = [...filesField.files]
  if (files.length > 0) void openFiles(files)
})

/* "file=" names what is played, a recording or a case; "sighting=", which the first links used, is still read. */
const query = new URLSearchParams(location.search)
const asked = query.get("file") ?? query.get("sighting")
if (asked) {
  urlField.value = asked
  // Arriving with a recording named in the URL means being shown it, not being shown a form: the
  // stage already sits above that form, and this puts it in view straight away rather than leaving
  // the reader to guess that the thing they followed a link for is further down.
  void openUrl(asked).then(() => showStage(false))
}`
  }

  render(language: SiteLanguage): string {
    switch (language) {
      case "fr": return this.fr()
      case "es": return this.es()
      case "it": return this.it()
      default: return this.en()
    }
  }

  private form(language: SiteLanguage): string {
    return `
    <div class="player-inputs">
      <form class="player-form" id="player-url-form">
        <label for="player-url">${({ en: "From a link", fr: "Depuis un lien", es: "Desde un enlace", it: "Da un link" })[language]}</label>
        <div class="player-row">
          <input id="player-url" type="url" spellcheck="false"
                 placeholder="https://…/sighting.json">
          <button class="btn btn-primary" type="submit">${({ en: "Play", fr: "Jouer", es: "Reproducir", it: "Riproduci" })[language]}</button>
        </div>
        <p class="small">${({
          en: "The full address of a recording or a case (.json), starting with https://.",
          fr: "L'adresse complète d'un enregistrement ou d'un dossier (.json), commençant par https://.",
          es: "La dirección completa de una grabación o de un caso (.json), que empiece por https://.",
          it: "L'indirizzo completo di una registrazione o di un caso (.json), che inizi con https://."
        })[language]}</p>
      </form>

      <div class="player-form">
        <label for="player-files">${({ en: "From your computer", fr: "Depuis votre ordinateur", es: "Desde tu ordenador", it: "Dal tuo computer" })[language]}</label>
        <input id="player-files" type="file" multiple accept=".json,application/json,image/*,.glb,.gltf,audio/*">
        <p class="small">${({
          en: "Choose the recording (.json), and with it the photos, models or sounds it names by a relative path: they are matched by name. Nothing is uploaded.",
          fr: "Choisissez l'enregistrement (.json), et avec lui les photos, modèles ou sons qu'il nomme par un chemin relatif : ils sont retrouvés par leur nom. Rien n'est envoyé.",
          es: "Elige la grabación (.json), y con ella las fotos, modelos o sonidos que nombra mediante una ruta relativa: se localizan por su nombre. No se sube nada.",
          it: "Scegli la registrazione (.json), e insieme a essa le foto, i modelli o i suoni che nomina con un percorso relativo: vengono ritrovati in base al nome. Non viene caricato nulla."
        })[language]}</p>
      </div>
    </div>
    <p class="player-status" id="player-status" role="status" aria-live="polite"></p>`
  }

  private en(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">Player</p>
    <h1 id="player-heading">Play any reconstruction.</h1>
    <p class="lede" id="player-lede">Point it at a reconstruction someone published, or open one
      from your own files. It is replayed in the real sky of the date and place it states.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded" id="player-stage-box" hidden>
      <rr0-sighting id="player-stage"></rr0-sighting>
      <div class="stage-caption">
        <div class="player-description" id="player-description" hidden></div>
      </div>
    </div>
${this.form("en")}
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>A link that opens a sighting</h2>
    <p>Anything on this page can be reached directly:
      <code>ufoathome.org/play/?file=</code> followed by the address of a reconstruction.
      That is the link to hand someone when you want them to see an account rather than read it —
      in an email, a post, a forum that allows nothing but text.
      Add <code>&amp;d=125</code> (or <code>1:30</code>, <code>1m30s</code>) to open it 125 seconds in, <code>&amp;t=02:33:15</code> to open it at a time said during the sighting, <code>&amp;labels=0</code> to hide the summary chips, <code>&amp;map=1</code> to open the witness's map, <code>&amp;moments=0</code> to hide the named moments or <code>&amp;compare=1</code> to compare the account with a reading; <a href="/docs/share/">the sharing page</a> writes them for you.</p>
    <p>It is also what every published reconstruction's own <q>i</q> panel hands out. The address is
      always a whole one, starting with https://: a bare name, or a path of this site alone, is not opened.</p>
    <p>To change what you are looking at rather than only watch it, <a href="/edit/">the
      editor</a> takes the same parameter. To put a reconstruction on a page of your own, see
      <a href="/docs/">the documentation</a>.</p>
  </div>
</section>
`
  }

  private fr(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">Lecteur</p>
    <h1 id="player-heading">Rejouer n'importe quelle reconstitution.</h1>
    <p class="lede" id="player-lede">Pointez-le vers une reconstitution publiée par quelqu'un, ou
      ouvrez-en une depuis vos fichiers. Elle est rejouée sous le ciel réel de la date et du lieu qu'elle énonce.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded" id="player-stage-box" hidden>
      <rr0-sighting id="player-stage"></rr0-sighting>
      <div class="stage-caption">
        <div class="player-description" id="player-description" hidden></div>
      </div>
    </div>
${this.form("fr")}
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Un lien qui ouvre une observation</h2>
    <p>Tout ce que porte cette page est atteignable directement :
      <code>ufoathome.org/play/?file=</code> suivi de l'adresse d'une reconstitution.
      C'est le lien à donner à quelqu'un quand on veut qu'il voie un récit plutôt qu'il le lise —
      dans un courriel, un message, un forum qui n'accepte que du texte.
      Ajoutez <code>&amp;d=125</code> (ou <code>1:30</code>, <code>1m30s</code>) pour l'ouvrir à 125 secondes, <code>&amp;t=02:33:15</code> pour l'ouvrir à une heure dite pendant l'observation, <code>&amp;labels=0</code> pour masquer les chips de résumé, <code>&amp;map=1</code> pour ouvrir la carte du témoin, <code>&amp;moments=0</code> pour masquer les moments nommés ou <code>&amp;compare=1</code> pour comparer le récit à une lecture ; <a href="/docs/share/">la page de partage</a> les écrit pour vous.</p>
    <p>C'est aussi ce que distribue le panneau <q>i</q> de chaque reconstitution publiée. L'adresse est
      toujours complète, commençant par https:// : un nom seul, ou un chemin de ce seul site, n'est pas ouvert.</p>
    <p>Pour modifier ce que vous regardez au lieu de seulement le regarder,
      <a href="/edit/">l'éditeur</a> prend le même paramètre. Pour poser une reconstitution
      sur une page à vous, voyez <a href="/docs/">la documentation</a>.</p>
  </div>
</section>
`
  }

  private es(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">Reproductor</p>
    <h1 id="player-heading">Reproducir cualquier reconstrucción.</h1>
    <p class="lede" id="player-lede">Apúntalo a una reconstrucción que alguien haya publicado, o abre
      una desde tus archivos. Se reproduce bajo el cielo real de la fecha y el lugar que indica.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded" id="player-stage-box" hidden>
      <rr0-sighting id="player-stage"></rr0-sighting>
      <div class="stage-caption">
        <div class="player-description" id="player-description" hidden></div>
      </div>
    </div>
${this.form("es")}
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Un enlace que abre un avistamiento</h2>
    <p>Todo lo que hay en esta página se puede alcanzar directamente:
      <code>ufoathome.org/play/?file=</code> seguido de la dirección de una reconstrucción.
      Ese es el enlace que hay que dar a alguien cuando quieres que vea un relato en lugar de leerlo —
      en un correo, una publicación, un foro que no admite más que texto.
      Añade <code>&amp;d=125</code> (o <code>1:30</code>, <code>1m30s</code>) para abrirlo en el segundo 125, <code>&amp;t=02:33:15</code> para abrirlo a una hora dicha durante la observación, <code>&amp;labels=0</code> para ocultar los chips del resumen, <code>&amp;map=1</code> para abrir el mapa del testigo, <code>&amp;moments=0</code> para ocultar los momentos con nombre o <code>&amp;compare=1</code> para comparar el relato con una lectura; <a href="/docs/share/">la página de compartir</a> los escribe por ti.</p>
    <p>Es también lo que reparte el panel <q>i</q> de cada reconstrucción publicada. La dirección es
      siempre completa, y empieza por https://: un nombre solo, o una ruta de este sitio únicamente, no se abre.</p>
    <p>Para cambiar lo que estás viendo en lugar de solo mirarlo, <a href="/edit/">el
      editor</a> admite el mismo parámetro. Para poner una reconstrucción en una página propia,
      consulta <a href="/docs/">la documentación</a>.</p>
  </div>
</section>
`
  }

  private it(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">Lettore</p>
    <h1 id="player-heading">Riprodurre qualsiasi ricostruzione.</h1>
    <p class="lede" id="player-lede">Puntalo su una ricostruzione pubblicata da qualcuno, oppure
      aprine una dai tuoi file. Viene riprodotta sotto il cielo reale della data e del luogo che indica.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded" id="player-stage-box" hidden>
      <rr0-sighting id="player-stage"></rr0-sighting>
      <div class="stage-caption">
        <div class="player-description" id="player-description" hidden></div>
      </div>
    </div>
${this.form("it")}
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Un link che apre un avvistamento</h2>
    <p>Tutto ciò che c'è in questa pagina è raggiungibile direttamente:
      <code>ufoathome.org/play/?file=</code> seguito dall'indirizzo di una ricostruzione.
      È il link da dare a qualcuno quando vuoi che veda un resoconto invece di leggerlo —
      in un'email, un post, un forum che accetta solo testo.
      Aggiungi <code>&amp;d=125</code> (o <code>1:30</code>, <code>1m30s</code>) per aprirlo al secondo 125, <code>&amp;t=02:33:15</code> per aprirlo a un'ora detta durante l'osservazione, <code>&amp;labels=0</code> per nascondere i chip del riepilogo, <code>&amp;map=1</code> per aprire la mappa del testimone, <code>&amp;moments=0</code> per nascondere i momenti nominati o <code>&amp;compare=1</code> per confrontare il resoconto con una lettura; <a href="/docs/share/">la pagina di condivisione</a> li scrive per te.</p>
    <p>È anche ciò che distribuisce il pannello <q>i</q> di ogni ricostruzione pubblicata. L'indirizzo è
      sempre completo, e inizia con https://: un nome da solo, o un percorso di questo solo sito, non viene aperto.</p>
    <p>Per modificare ciò che stai guardando invece di limitarti a guardarlo, <a href="/edit/">l'editor</a>
      accetta lo stesso parametro. Per mettere una ricostruzione su una tua pagina, consulta
      <a href="/docs/">la documentazione</a>.</p>
  </div>
</section>
`
  }
}
