import type { PageMeta, SiteLanguage, SitePage } from "../SitePage.js"
import { RecordingTitle } from "./RecordingTitle.js"

/** The editor itself, followed by its manual: what each of the eight groups is for. */
export class EditorPage implements SitePage {

  readonly meta: PageMeta = {
    slug: "edit",
    navLabel: { en: "Editor", fr: "Éditeur", es: "Editor", it: "Editor" },
    title: {
      en: "The editor, and how to use it",
      fr: "L'éditeur, et comment s'en servir",
      es: "El editor, y cómo usarlo",
      it: "L'editor, e come usarlo"
    },
    description: {
      en: "Record a sighting: draw the shape, state the date, the place and the instrument, and let "
        + "the sky, the weather and the ground be looked up. The full manual of the UFO@home editor.",
      fr: "Enregistrer une observation : dessiner la forme, énoncer la date, le lieu et l'instrument, "
        + "et laisser le ciel, la météo et le sol être relevés. Le manuel complet de l'éditeur UFO@home.",
      es: "Registrar un avistamiento: dibujar la forma, indicar la fecha, el lugar y el instrumento, y "
        + "dejar que se consulten el cielo, el tiempo y el terreno. El manual completo del editor de UFO@home.",
      it: "Registrare un avvistamento: disegnare la forma, indicare la data, il luogo e lo strumento, e "
        + "lasciare che il cielo, il meteo e il terreno vengano ricavati. Il manuale completo dell'editor di UFO@home."
    },
    modules: ["/lib/rr0-sighting-editor.mjs"]
  }

  /**
   * `?file=` opens the editor on an existing recording — the parameter every "edit this
   * observation" link in a published reconstruction carries.
   *
   * It is always a whole address (https://…), loaded as given: this is a tool meant to open recordings hosted anywhere. A bare name or a
   * path of this site is not opened: a link that only works on one site cannot be handed on.
   */
  script(language: SiteLanguage): string {
    const demoTitles = JSON.stringify(RecordingTitle.demoTitles(language))
    const editing = JSON.stringify(({ en: "Editing {title}", fr: "Éditer {title}", es: "Editar {title}", it: "Modifica {title}" })[language])
    return `const editor = document.getElementById("editor")
/* "file=" names what is opened, a recording or a case; "sighting=", which the first links used, is still read. */
const query = new URLSearchParams(location.search)
const requested = query.get("file") ?? query.get("sighting")
/* Which recording of a case it opens on, when what is asked for is a case. */
const requestedTrack = new URLSearchParams(location.search).get("track")
const demoTitles = ${demoTitles}
const editing = ${editing}
const heading = document.querySelector(".hero h1")
const generalHeading = heading && heading.textContent
const generalTitle = document.title

${RecordingTitle.SCRIPT}

/* Names the observation being edited, as the Player names the one it plays: "Record a sighting" says what the editor is for, and
   once it holds one in particular the heading says which. Nothing is renamed for a new, unnamed recording. */
const announce = title => {
  if (!heading) return
  if (!title) {
    heading.textContent = generalHeading
    document.title = generalTitle
    return
  }
  const sentence = editing.replace("{title}", title)
  heading.textContent = sentence + "."
  document.title = sentence + " — UFO@home"
}
/* The recording arrives after its address is set, so the name is asked again until the editor holds it (its own id or its witness, which
   is what names it) or the wait is long enough to say it never will. A demo is named at once, by this site's own name for it. */
const announceWhenLoaded = src => {
  announce(titleOf(undefined, src))
  let tries = 0
  const timer = setInterval(() => {
    const sighting = editor.sightingData
    const named = sighting && (sighting.id || sighting.observer || sighting.title)
    if (named) announce(titleOf(sighting, src))
    if (named || ++tries > 50) clearInterval(timer)
  }, 200)
}

/* The example under the editor is the recording being edited, when it came from an address, and
   the link that replays it beside it: the one a reader wants to hand on once they are done. Socorro
   until then. It follows a recording loaded from the editor's own address field too, which sets
   the same src; one read from a file has no address, and leaves the example as it was. */
const EXAMPLE = "https://ufoathome.org/demo-data/observer-socorro.json"
const isWhole = value => /^https?:[/][/]/i.test(value)
const showExample = value => {
  for (const [id, path] of [["sighting-edit", "/edit/"], ["sighting-play", "/play/"]]) {
    const link = document.getElementById(id)
    if (!link) continue
    link.href = path + "?file=" + encodeURIComponent(value)
    link.querySelector("code").textContent = path + "?file=" + value
  }
}
showExample(requested && isWhole(requested) ? requested : EXAMPLE)
if (editor) {
  new MutationObserver(() => {
    const src = editor.getAttribute("src")
    if (!src) return
    announceWhenLoaded(src)
    showExample(new URL(src, location.href).href)
  }).observe(editor, { attributes: true, attributeFilter: ["src"] })
}
if (editor && requested) {
  if (isWhole(requested)) {
    if (requestedTrack) editor.setAttribute("track", requestedTrack)
    editor.setAttribute("src", requested)
    editor.scrollIntoView({ block: "start" })
  } else {
    const refused = document.getElementById("file-refused")
    if (refused) refused.hidden = false
  }
}

/* The manual for a strip of eight panels is itself a strip of eight panels: the section below
   turns into the same one-open-at-a-time control the editor above it uses, so the shape of the
   page teaches the shape of the tool. Built here rather than written into the HTML so that a
   reader without this script still gets all eight descriptions, one after another. */
const docs = document.querySelector(".group-docs")
if (docs) {
  const panels = [...docs.querySelectorAll(".group-doc")]
  const tabs = document.createElement("div")
  tabs.className = "group-docs-tabs"
  tabs.setAttribute("role", "tablist")
  const buttons = panels.map((panel, index) => {
    const heading = panel.querySelector("h3")
    const button = document.createElement("button")
    button.type = "button"
    button.className = "group-docs-tab"
    button.setAttribute("role", "tab")
    /* The heading's own text, so the eight names cannot drift from the eight sections, and its own
       id as the target, so the anchor beside it still leads here. */
    button.textContent = heading.textContent.replace("#", "").trim()
    button.dataset.target = heading.id
    button.addEventListener("click", () => show(index))
    tabs.append(button)
    return button
  })
  const show = index => {
    panels.forEach((panel, i) => (panel.hidden = i !== index))
    buttons.forEach((button, i) => button.setAttribute("aria-selected", String(i === index)))
  }
  docs.before(tabs)
  docs.classList.add("is-tabbed")
  /* A link to one group's own heading has to open the panel holding it, or it would scroll to
     something hidden — which is the whole failure mode of putting prose behind tabs. */
  const fromHash = () => {
    const target = decodeURIComponent(location.hash.slice(1))
    const index = buttons.findIndex(button => button.dataset.target === target)
    show(index === -1 ? 0 : index)
    if (index !== -1) panels[index].scrollIntoView({ block: "start" })
  }
  addEventListener("hashchange", fromHash)
  fromHash()
}`
  }

  render(language: SiteLanguage): string {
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

  private en(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">The editor</p>
    <h1>Record a sighting.</h1>
    <p class="lede">Everything below is live. Nothing you do here is uploaded anywhere — the
      recording exists in your browser until you press <strong>Save</strong>, which hands you the case
      and its sightings, files that are yours.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded">
      <rr0-case-editor id="editor" in-place></rr0-case-editor>
    </div>
    <p class="small">Opening it on an existing recording or case: add <code>?file=</code> and its full address, starting with https:// (<code>?sighting=</code>, its former name, still works) — for instance
      <a id="sighting-edit" href="/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>,
      which replays at <a id="sighting-play" href="/play/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/play/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>.</p>
    <p class="small player-status is-error" id="file-refused" hidden>Only a full address, starting with https://, is opened here.</p>
      </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2 id="case">A case, and its sightings</h2>
    <p>The address may be a case's <code>case.json</code>. The editor then shows <strong>the case</strong> on top, the events it holds under it, and the event opened from them in the editor of its kind. <code>&amp;track=</code> names the recording it opens on.</p>
    <ul class="plain">
      <li><strong>The case</strong> says its title at the top, with <em>Report</em>, <em>Read</em>, <em>Share</em> and <em>Save</em> beside it; at the top of its events come its <em>Title</em>, its date (<em>When</em>: the same picker, qualifier and EDTF text as a sighting's start) and its <em>ID</em>.</li>
      <li>Two tabs, each with its pictogram, as a recording's editor has: <strong>Events</strong> and <strong>File</strong>. The File tab shows <code>case.json</code> as text, which can be edited (what reads as a case is the case at once, what does not yet is said and leaves the case as it was), loaded from a JSON file or an address in place of the case open (asked first when changes were not saved), and saved. Its keys are completed from the case's own description, <a href="/case.schema.json"><code>case.schema.json</code></a>, generated from the type like the recording's.</li>
      <li><strong>Events</strong> is the case's history: a card for each thing the case holds, in the order of time — the witnesses' accounts (“Sighting of Q. B.”), the readings of them, each a recording of its own, and the interviews (“Interview of Q. B.”). Chips over the list show or hide each kind, with how many of it the case holds, and the button beside <em>Add an event</em> groups the readings under the sighting they read, folded away or not (a choice remembered, the same as the case reader's). A card opens its event, and what was changed in the others is kept. Given the width, the list stays on the left beside the event open, lit in it: the grip on its edge resizes its column (a double click gives it back its width, which is remembered), down to the events' marks alone. Narrower, the event takes the list's place, and <em>Case</em> leads back to it. The event open says its kind above its title, with <em>Undo</em> and <em>Redo</em> on its right. An account or a reading opens in the editor of a recording; an interview, which is not a recording, opens in an <code>&lt;rr0-interview-editor&gt;</code>: its title, the witnesses it was held with (checked among the case's witnesses, at least one, possibly several), when, through what medium (face to face, phone, video call, chat, email, letter), who held it (one or several interviewers) and its description. It has three groups, as a recording's editor has: the <em>Summary</em>, which holds those; the <em>Exchanges</em>, which reads the interview as a dialogue (who said what; the time of each turn is its tooltip; a passage taken out of the published file is blacked out, with its reason as a tooltip; a passage that tells of a moment of the sighting has a link that shows the sighting at that moment, and the sighting lists such passages under it, each a link back); and the <em>File</em>, which holds the interview's transcript with the address of its file, as text to edit, to load from a file or an address and to save. The file holds everything the summary shows, and the two are kept the same, whichever is edited.</li>
      <li>An event's <strong>ID</strong> in the case, which a reading or an interview names it by, is not typed in the editor. An event the case gives none is given one: the ID its recording states for its witness, else one made from its title (<code>observer-a-nassau</code>), else from the witness's family name (<code>trent</code>), followed by <code>-2</code>, <code>-3</code>… when it is taken. It is changed in the <em>File</em> tab only, in <code>case.json</code>, with the readings and interviews that name it. It is made of letters, digits, hyphens and underscores, and no other event of the case may have it; a reading that names an ID no event has is reported in the Events tab.</li>
      <li><strong>+ Add an event</strong> opens, under the button, what the event is to be: its <em>Type</em>, then what that type asks. An <em>Sighting</em> is a recording, blank, from a file or from an address, with its witness and its date. A <em>Reading</em> asks which sighting it is a <em>Reading of</em>, its title and its <em>Investigator</em>; it is dated today, which cannot be changed, and the case lists it marked <code>interpretationOf</code>. Blank, it starts as a copy of the whole scene of the account it reads. An <em>Interview</em> is described right there: whom it was held with (one of the case's witnesses), a title and who held it; its transcript address is filled in afterwards. Escape or a click beside it closes it.</li>
      <li>The <strong>Analysis</strong> tab, beside the events (its own icon on the case's player), gathers what bears on the whole case, loaded only when it is opened: the readings compared, the hypotheses weighed, what the tools of your modules make of the case (a statistical orientation, for instance: each value it was sent, and where it came from), and the report. <strong>Report</strong> exports a report of the case: each witness's indications and what they rest on, the readings compared, each reading's supposed values, findings and sensitivity, and a figure of each witness's sky with where each reading places the phenomenon. As a page standing on its own (<em>HTML</em>), printed or saved as a <em>PDF</em> by the browser, as data (<em>JSON</em>, with every computed result) or as tables for a spreadsheet (<em>CSV</em>, in a zip). It is worked out from the case as it is being edited.</li>
      <li>Each reading's card says its <strong>sensitivity</strong>: how many of the witness's indications it reproduces (only the directions and sizes the recording traces to the witness, judged with a witness's uncertainty), then, unfolded, how far each value it supposed can be moved before it reproduces less, against how uncertain that value is: a <em>sufficient margin</em>, or a <em>fine-tuning</em>. In the <strong>Analysis</strong> tab, <strong>Readings compared</strong> sets them side by side, grouped by hypothesis across the witnesses it is read for, with how many values each supposed, the best first (what reproduces the most, and the most robustly), or ordered by any column whose head is pressed, again the other way; the player of a case shows the same. At night a body that carries lamps is sized by the light they make in the eye, by Tycho Brahe's star sizes carried past them, a contested law the sensitivity says it used.</li>
      <li><strong>A reading's card says what it was tested against</strong>: each of its findings with its mark (✓ holds, ✗ fails, ? could not be tested), and its card in red when it contradicts what is established, orange when it is not settled, green when every test holds, no colour while nobody has tested it. Besides the findings written in it (<code>findings</code>), the editor sets it against its account by itself: its date and place within what is known of the account's (a value's <code>range</code>), and its Sun, put together from its date, hour, place and heading, lighting the scene as the picture shows it (<code>lighting</code>). In a reading, the date's picker offers only those dates, a date or a place entered beyond is brought back within, an hour the light rules out to the nearest of that day it allows, and what still contradicts the account marks its field in red, with why. A reading that says how the phenomenon came to be in the picture (<code>mechanism</code>) is set in its MOST FAVOURABLE CONFIGURATION and measured there: the speck placed where it stays nearest the phenomenon all along, the drop driven the one way that follows it best, the ghost under the Sun the account allows that lays it closest. How far it still stays from the phenomenon is a finding computed rather than written, and that is the configuration the scene shows.</li>
      <li><strong>The padlock</strong>, in the corner of an event's card, freezes the event, and the icon beside it clones it — a recording only, since hearing a witness again is holding another interview. Freeze a reconstruction once work rests ON it: an interview held to hear what the witness makes of it, a hypothesis set against it. Nothing can then be typed into it nor can it be deleted, a note over its editor says why (with <em>Thaw</em>), and its card carries <em>Frozen</em> with a dimmed edge. What the editor held is written into it first, so freezing keeps what is on screen and not what was last on file. <em>Cloning</em> copies it under an ID of its own and opens the copy, which is what you carry on with; the original stays as it is, frozen if it was, which is why a clone is wanted at all. A reading's clone keeps what it reads and whose it is.</li>
      <li>The <strong>bin</strong>, in the same corner, removes that event from the case, once asked; the file of a recording is not deleted. A sighting a reading still reads cannot be removed: delete its readings first. A case keeps at least one recording.</li>
      <li><strong>Save</strong>, at the top of the case, is on only while there is something to save. It writes a zip of the case and every sighting beside it; the arrow beside it opens its option, <em>Also save the sightings</em>, which, unticked, writes only <code>case.json</code>. The File tab's own <em>Save</em> asks the same.</li>
      <li><strong>Read</strong> shows what is being edited as a reader sees it, in place of the editor, without saving anything: the reader's pencil comes back to the editor as it was left, its history and the event open included.</li>
      <li>Everything is in a case, a single sighting too. A recording opened alone (a file, an address) opens in a case made around it, and a blank start is a case with a blank sighting in it. A recording read from an address stays there, under its own name, and the case stands beside it: its relative addresses (a model, a picture) keep their meaning, and <em>Share</em> gives that address while the case holds nothing else. Nothing is to save until something is changed; saved, the recording goes with <code>case.json</code>.</li>
      <li>A dot ● after the sighting's last tab says that the sighting open holds changes not saved; <em>Save</em> being on says the case does. While they do, the editor asks before the page is left or the recording replaced.</li>
    </ul>
    <p>This is <code>&lt;rr0-case-editor&gt;</code>, which holds the editor of one recording and hands it one at a time.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 id="manual">Three gestures to a first recording</h2>
    <ol class="steps">
      <li>
        <h3>Say when and where</h3>
        <p>Fill the witness's <strong>Position</strong> and the <strong>Date</strong>. That is the moment the
          sky appears: the Sun, the Moon and its phase, the planets, the stars of that night — and
          the weather record for that hour is fetched on its own. Doing it first means drawing
          against the real sky rather than on an empty canvas.</p>
      </li>
      <li>
        <h3>Draw it</h3>
        <p>Open the <strong>Phenomenon</strong> group. Add a shape with the <strong>+</strong> of its list: an <em>oval</em>, a <em>polygon</em> or a ready-made one (triangle, saucer, cigar, chevron, light). Then set its
          colour, its transparency, its halo, how dazzling it was and how blurred its edges looked.
          Drag its handles on the canvas to size it; a polygon's vertices can be added, moved and
          deleted individually.</p>
      </li>
      <li>
        <h3>Give it a movement</h3>
        <p>Move the playhead to an instant of the sighting and put the shape where it was
          then: drag it, size it with its handles, or edit its fields. Each of those writes a
          <strong>keyframe</strong> at that instant. Do it again at another instant and playback blends
          from one keyframe to the next: two or three are often enough for a straight line or a slow
          drift. For a path that no pair of keyframes would draw, press <strong>Record</strong> instead
          and move the pointer over the canvas along it, then <strong>Stop</strong>: playback replays
          the gesture over the sighting's <em>real</em> duration, so a five-minute sighting takes
          five minutes, not the second the drag took.</p>
      </li>
    </ol>
    <p class="small">Under the playback bar, a tick marks each keyframe of what the open group edits
      (the selected shapes, the witness, the weather, the sound; all of them from the other groups),
      and a taller amber one each named moment. A press within a few pixels of one lands on it
      exactly, the bar names it under the pointer, and <strong>◂◆</strong> / <strong>◆▸</strong> go
      to the previous or next one — so an existing keyframe is changed rather than a new one made a
      few milliseconds beside it.</p>
    <p class="small">A row of chips under the render lists everything the recording actually
      asserts — and only that. Click one to jump to the field it came from. A value a data source
      supplied rather than you is marked as such.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>The ten groups</h2>
    <p class="lede prose-wide">One panel opens at a time, so the render stays on screen while you
      edit.</p>
    <p class="prose-wide">The groups are the editor's tabs (under the render in one column, across the editor in two), each with its pictogram, underlined in the colour of its state:
      green when it is complete, orange while something in it is still to answer, red when something in it is wrong. Given the width
      (a computer's screen), the editor has two columns: on the left, the titles of the open group's sections, each with its pictogram;
      on the right, the render and, under it, the section chosen on the left, alone. A group in parts (Sky, Phenomenon) lists its parts
      there instead. The grip on that column's edge resizes it (a double click gives it back its width, which is remembered), down to its
      pictograms alone. Narrower, every section is shown folded to its title, which opens it, and a field you are sent to opens its own.
      A section's less used settings wait at its end, under <em>More settings</em>.</p>

    <div class="group-docs">
      <div class="group-doc">
      <h3>Summary</h3>
      <p>State what this recording is about: an
        <strong>ID</strong>, a <strong>description</strong>, <strong>tags</strong>. The ID is this
        account's own, the day and then who saw it (<code>1964-04-24-ZamoraLonnie</code>); a recording
        does not name its case, it is <a href="/docs/format/#several-observers-the-case">the case</a>
        that names its accounts and gives a page its witness picker.</p>
    </div>

    <div class="group-doc">
      <h3>Witness</h3>
      <p>Who gave the account — and, just as importantly, <strong>what they observed it
        through</strong>. An eye is not a lens: naked-eye vision maps an angle to an angle, a camera
        maps it to <code>f·tan θ</code>, and the two draw genuinely different frames. Pick a camera
        and its <strong>focal length</strong>, <strong>aperture</strong>, <strong>exposure</strong>
        and <strong>focus distance</strong> become available — each disabled where the device fixed
        it, because the owner of a fixed-focus snapshot camera had nothing to choose. Instruments
        outside the sighting's own date are left out of the list, except the one the recording
        already names, which is kept and flagged. A device that records also takes its <strong>sensitivity</strong> (ISO): left empty, a phone sets its own; stated, it is set by hand, as in its manual mode. And a phone's <strong>metering</strong> says how it read the light: the mean of the whole frame (older phones, camcorders), which burns a bright light in a dark frame out to white, or keeping its highlights (recent phones, the default), which keeps a lantern twenty metres off orange and the rest of the night darker.</p>
      <p><strong>Film</strong>: for a device that takes one, the list offers the films of its format, those not on sale in the year of the recording greyed with their dates. A film gives the speed and how the picture answers light, black and white included. The list holds only what a source dates: a missing film is one nobody has looked up yet. <strong>35 mm film camera, seen on television</strong> adds what such a copy adds: its contrast, softness, dust, weave and grain.</p>
      <p>A camera's frame is letterboxed inside the element at its own proportions, and its field
        becomes the default one; the eye, or a camera of unknown make, is drawn 16:9 with a 60°
        vertical field. Changing the instrument re-projects the shapes: they keep their angles, so
        they move as well as change size. The exposure stays within what the device allowed (1/1000
        to 8 s for an unknown camera, 10 s for a phone); only the 35 mm SLRs have a B setting, up to
        an hour. A long pose is drawn at once as the viewfinder showed it, then fills in into the
        photograph as the scene settles.</p>
      <p><strong>Roll</strong> sits here rather than with the place, because it is how the device
        was <em>held</em> — a camera askew, a head leaned over — not where the witness stood.</p>
      <p>A device that records a picture lays its <strong>lens ghosts</strong> over every light of it: fainter, out-of-focus copies on the
        line through the centre of the picture, mirrored through it for a phone's main one. Below the instrument, <strong>Taken
        through</strong> says what was in front of the lens (a filter, a window, a windscreen, each adding a ghost or a twin of every light),
        and <strong>Drops on the glass</strong>, <strong>Condensation</strong> and <strong>Dirt</strong> (0 to 1) what was on that glass,
        each scattering a halo round every light. Left blank, the drops follow the rain or snow of the weather, unless <strong>Sheltered
        from the rain</strong> is ticked. Pointing at a ghost in the picture names the light it comes from and draws the way to it; with Alt held, a drop on the glass names itself rather than what is behind it.</p>
      <p>A <strong>thermal</strong> device, the <strong>Airborne thermal turret</strong> (a drone's or an aircraft's sensor turret, as the PURSUE videos show it), records the temperature of things rather than their light, and the picture is drawn by a pass of its own, loaded only for it. Its sensitivity, film and metering are hidden: <strong>Gain</strong> and <strong>Polarity</strong> take their place, each the device's own when left so. The gain is <em>automatic (linear)</em>, a straight line through the frame's mean that follows it, <em>equalized (plateau)</em>, which shows a few kelvins within the ground as well as the step to the sky, or <em>manual</em>, with a <strong>Level</strong> (the temperature at mid-grey, the surface air's when blank) and a <strong>Span</strong> (the kelvins from black to white, 20 when blank). <em>White hot</em> shows warmer lighter, <em>black hot</em> colder lighter. The scene is drawn at the air and sea temperatures of the weather (<code>temperatureC</code>, <code>seaSurfaceTemperatureC</code>), the Sun warming what faces it; a thermal picture has no lens ghosts and no shadows.</p>
    </div>

    <div class="group-doc">
      <h3 id="location">Witness position</h3>
      <p>There is no Location tab: a witness who moves has no one place. Where a witness was is the <strong>Position</strong> section
        of the <strong>Witness</strong> tab, for the witness picked in its list, this account's own or another one of the scene.</p>
      <p>Account names a place, it does not give coordinates. So type the name and press
        <strong>Locate</strong>: latitude and longitude are filled from OpenStreetMap's own
        geocoder, every candidate stays listed, and picking another moves the witness. What is
        stored is the <em>qualified</em> name that was resolved, so a later reader lands on the same
        spot. Move a coordinate by hand and a name that came from a search is re-derived, or cleared — a
        name describing somewhere the sighting is no longer at would be a written false statement. A
        name you typed yourself is kept as typed and never replaced, even when no lookup finds it.</p>
      <p><strong>Heading</strong> is the direction faced, <strong>Tilt</strong> how far up or down,
        and <strong>Altitude</strong> is above sea level, floored by the ground's own height at that
        location: a witness in the Alps is not at 0 m. The sources of relief and imagery are chosen behind
        the gear of the <strong>Environment</strong> tab, which draws what they give; the night sky is in the <strong>Sky</strong> tab,
        and what is heard around in <strong>Environment</strong>.</p>
      <p>Position, heading and tilt are written at the playhead, as a keyframe of the witness's
        track: set them at another moment and the witness moves or turns between the two.</p>
      <p>The <strong>map</strong> over the render does the same for the position: click bare ground
        and the witness stands there at the playhead, exactly as if both coordinates had been typed.
        The wheel zooms around the pointer, a drag moves the ground, and <strong>+</strong>,
        <strong>−</strong> and <strong>⤢</strong> (back to the whole path) are there for whoever has
        neither.</p>
    </div>

    <div class="group-doc">
      <h3>Date</h3>
      <p>A start, an end, a duration — and a <strong>time zone</strong>, which is the rule, not the
        number. Pick the witness's own zone and the offset is derived from that zone's rules
        <em>at the sighting's date</em>: Valensole in July 1965 resolves to UTC+1, not today's
        UTC+2, because France only reintroduced summer time in 1976.</p>
      <p>The zone is filled in from the coordinates, and never replaces one you chose. Zone
        boundaries are coarse (Montgomery, Alabama falls in America/Chicago, which kept summer time
        in 1948 when Alabama did not), so the two are one thing said both ways, kept in step: pick a zone and the offset follows; type an offset and a zone that reads it that day is picked (the place's own when it fits). The only other choice is <em>unknown</em>, which has no offset, and a number no zone reads that day is refused. An offset that
        no clock at that longitude could have kept is flagged, the meridian's solar time in its
        tooltip. Editing either date drops an explicit duration once the two dates give an exact
        length of their own.</p>
      <p>Each date is either <strong>precise</strong> — a picker, for an exact full instant — or said in <strong>EDTF</strong>, a text, for everything a picker cannot say: a bare year, a month, a time with no date, or any date in doubt, which ends with <code>?</code> (uncertain), <code>~</code> (approximate) or <code>%</code> (both). The button beside it says which it is and swaps the two, putting the caret in the field, as a click on the date's label does. Hovering the text shows, in its tooltip, what was understood (“→ July 1965 — uncertain”), and a <strong>(?)</strong> in the field lists the syntax. Most archives need EDTF — of 241 case files on rr0.org, 43% state a bare year and only 17% a date with a time. A case's own date is the same field. <strong>Duration</strong> is said the same way: precise, a number of seconds, or as it was stated — an ISO 8601 duration with a doubt or a range (<code>PT10M~</code>, <code>PT5M/PT10M</code>) — and, in brackets after it, the one length the simulation is played at.
      <p><strong>Moments</strong> names the instant at the playhead (A, B, C… as case sketches do),
        with a sentence of what happens then. Picking one in the list goes there; <strong>🎯</strong>
        goes back to the one shown, which the list cannot do once playback has moved on past it.</p>
    </div>

    <div class="group-doc">
      <h3>Environment</h3>
      <p>What stood around the witness, at a real distance east and north: buildings with their
        floors and windows, trees, streetlights, vehicles, aircraft — and <strong>other
        witnesses</strong>. This is the only thing that can put a number on a distance: if the phenomenon
        passed <em>behind</em> that hangar it was at least that far, if <em>in front of</em> that
        tree, at most. Each crossing narrows the phenomenon's real width from one side for the whole
        recording; the result appears under the apparent size, and reads “unknown” when nothing
        crosses its line of sight, which is the honest answer for most sightings.</p>
      <p><strong>The scenery comes by itself, where a place has been surveyed.</strong> When you give the recording a place (by name, by coordinates, or by moving the witness), the editor asks the survey that covers it for what stands within a hundred metres, and puts each tree, building, bridge and span of electric line in the list, at its measured place, height and width: in France, the IGN's LiDAR HD (a scan of the whole country from the air) for the trees and buildings, and its map for the bridges and the overhead lines, with their voltage. Nothing to press. A line under the list says how many were found, and a choice beside it says which survey it comes from: <em>IGN LiDAR HD + BD TOPO</em> (the default, which knows the most), the laser alone, the map alone, or <em>File</em>, which keeps the scenery the recording says and asks no survey any more, even as the witness moves (the choice is the recording's, and links to its item of the Files tab), or <em>None</em>, which leaves the scenery to you and takes away what a survey had brought (Undo puts it back; what you placed stays; your browser remembers the choice: asking sends the place to that service). Choosing another survey asks it at once for the place the recording stands at, and replaces what the first brought. Elsewhere, and wherever no survey covers the place, nothing is asked and nothing is said.
        What is taken is of the day of the survey, which is not the day of the recording: keep it, move it, resize it or delete it, like anything else. Of each kind it brings nothing where you have placed some of your own (those you placed stay), and it is never added to a recording that is merely loaded. Moving the witness to another place replaces what a survey brought for the first, and nothing else.</p>
      <p>The survey also <strong>names</strong> what it knows the name of. A building takes the name of the zone the map gives it (<em>Mairie de Saint-Lô</em>, a post office, a belfry), the parts of one numbered; a bridge is named for the road it carries (<em>Bridge (Rue de Carentan)</em>), a span of line for its voltage; the others are numbered like anything you add. In France the <strong>roads</strong> of the scene come from the same map, with their names, rather than from OpenStreetMap, which too often did not answer. Buildings, like trees, stand on the lowest ground under them, as they are built into a slope; and a span of line meets the ground at both its poles.</p>
      <p>The <strong>radius</strong> next to the choice says how far round the witness the survey is asked, from 20 m to 3 km (100 m by default, and the browser remembers it): a wider one brings the farther buildings, bridges and lines from the map. The laser, which gives the trees, is asked within 150 m only. Outside France, where the laser has not flown, the buildings come from OpenStreetMap (anything its volunteers wrote of a building is drawn: height, roof, colours; the rest is an ordinary building), without trees; choose it in the list of surveys to have it anywhere.</p>
      <p>The <strong>street lamps, traffic lights, pedestrian crossings and road signs</strong> come with any survey, from OpenStreetMap; in Paris the lamps come from the city's own inventory (Paris Data), every lamp at its place with the colour and the flux of its light, a sodium lamp's orange as an LED's white. OpenStreetMap is often slow or down: the line under the survey then says the lighting is awaited, and plants it when it comes, without you doing anything (one step of the history), or says it is unavailable for now with a <strong>Retry</strong> button.</p>
      <p>While the scenery is being looked up, a <strong>spinner</strong> stands over the picture; choosing "None" in the list of surveys stops the wait (what the survey answers afterwards is dropped). What was taken is <strong>dated</strong>: the status line gives the day of the laser flight, of the aerial photograph and of the map's last edition, and each object keeps the newest day it was drawn from (<code>surveyedOn</code>). Where that day is <strong>later than the sighting</strong>, a warning says so, and goes on saying it if the date of the sighting is changed afterwards: the scenery is then a landmark, not what stood there.</p>
      <p>A building's <strong>roof</strong> is read too: from the laser, a roof with two or four slopes (and which way its ridge runs) or a flat one, with the building then as high as its ridge; from the aerial photograph, its colour (tile, slate, zinc), taken without the green of the trees over it. A roof the survey cannot read stays a plain box, not a guess.</p>
      <p>The <strong>walls</strong> are drawn as walls: the colour of the material the map states for them (stone, brick, concrete, breeze block, wood; a pale plaster, a little different from one house to the next, where it states none, which is two buildings in five), with windows on every floor and a door on the ground floor of the front face. They are the typical windows of a facade, not the windows of that house, and some of them are lit once the Sun is well below the horizon: about half in the evening, practically none from three to five in the morning, a few more at dawn, by the hour on the clock (always the same windows, so those lit at three are still lit at nine). The hours follow the French time-use survey (INSEE, <em>Enquête Emploi du temps</em> 2009-2010: half of couples asleep at 22:40 and half up at 7:00, nine in ten asleep from 1:00 to 6:00); the curve between those points, the two in a hundred always up and the half of the windows lit when everybody is up are assumptions. Everything about the walls and the roof (their colour, plain walls, the roof's shape, rise and ridge) can be edited afterwards in the building's properties, like any other decor.</p>
      <p><strong>Click an object in the picture to select it:</strong> the Environment group opens on it, framed, ready to move, size or turn. Drag the selected object to carry it over the ground; hold <kbd>Shift</kbd> to carry it east-west only, <kbd>Alt</kbd> north-south only, <kbd>Ctrl</kbd> up and down only. Hold <kbd>Cmd</kbd> (or two of those keys) with the press and it is the view that turns, as over bare ground — the way to turn it from over a forest, where every press lands on a tree. Turning the view sets the camera's pose at the instant shown; hold <kbd>Alt</kbd> as it turns (<kbd>Cmd</kbd>+<kbd>Alt</kbd> from over an object) and that key sets the view of this instant alone: the camera's turn to and from it is left out of the picture, where a pose of a film camera would otherwise smear it. A caption over the scene says so while the view turns, and what the drag changes is said over it as it does: the heading in degrees, with the points of the compass on the horizon, and the horizon with the tilt. Hovering the scene shows neither.</p>
      <p><strong>Several witnesses, and their points of view.</strong> A witness placed here can
        carry the URL of their <em>own</em> recording, and right-clicking them in the scene offers
        to view it — which loads their account and puts you where they stood, looking the way they
        looked. Two people a hundred metres apart did not see the same thing, and being able to step
        from one to the other is how that stops being an assertion and becomes something to check.
        The <strong>🎯</strong> button does the smaller version of the same thing: it turns the
        current witness to face whatever is selected.</p>
      <p>Published together, those recordings become the witness picker a reader gets — see
        <a href="/docs/format/#several-observers-the-case">the case</a> that lists them.</p>
      <p>Beyond placement and size, an object has the <strong>properties its kind has</strong>, drawn from what the kind says it lets you set: floors, walls and roof for a building, and its <strong>Interior</strong>: the window the witness stands at (its face, floor and bay, and what they look toward), and the state of each window, picked with a click on it in the scene or named by its face, floor and bay (open, shutters, curtains, a lamp on or off whatever the hour, how bright and what colour its light is); the windows of a car, whose windscreen and rear window never open; the span, deck and railing of a bridge; the poles and strand of an overhead line. A field left empty states nothing and shows, greyed, the value the scene uses. A model carries its own colours, so the single <strong>Colour</strong> is offered for the built-in shapes only; a model can instead offer the colour of a part of itself — the costume of a figure, the leaves of a tree — or a switch of one of its parts — an airliner's retracted landing gear — and any other setting of its own, which appear here the same way.</p>
      <p>Decor can also <strong>move</strong> (an aircraft crossing the sky, a car driving past) and
        carry <strong>lights</strong> with real, regulated flash rates — anticollision beacons at
        40–100 a minute, hazard flashers at 60–120. On a long exposure that rate is drawn: steady
        lamps leave lines, flashing ones leave dots at regular intervals, which is exactly how a
        photograph of an airliner is told from a photograph of something that does not blink.</p>
      <p>The <strong>ready-made sets of lamps</strong> offered for an object are those that suit the model it is drawn as, and are scaled to the size of the machine: an airliner is not offered a helicopter's, a patrol car gets its emergency beacons. The model also says what noise an aircraft makes in flight (an A350 is heard as a wide-body, a stand-in for something whose noise nobody reported is silent) and gives a vehicle its engine.</p>
      <p>A <strong>vehicle's lights</strong> are a setting and not a switch, because not everybody puts them on, nor as they should: <strong>off</strong>, <strong>position lights</strong> (which show the vehicle and light nothing), <strong>dipped beam</strong>, <strong>main beam</strong> (far, narrow, dazzling) or <strong>fog lamps</strong> (low and wide). Choose it in the object's <em>State</em> group at the instant you want it to change: it is written as a keyframe, as the lamp switch is, and holds until the next. A beam really lights the road, the verges, the trees and the walls in front of the vehicle. <strong>Auto</strong> puts the dipped beam on by itself from the dusk on, which is what a driver does. Seat the witness in a vehicle or an aircraft and it is the one they ride: they hear it from inside and its beam lights the road ahead of them; without a track of its own it goes where they go.</p>
    </div>

    <div class="group-doc">
      <h3>Sky</h3>
      <p>The one group that is not account. Weather is a measurable fact about a place at an
        instant, and the Location and Date groups already state both, so it is looked up from ERA5, the
        ECMWF reanalysis, and shown <em>read-only</em> above a line naming the dataset and the exact
        UTC instant described. A wrong time zone shows up there before it shows up in the sky.</p>
      <p>Choosing <strong>File</strong> rather than <strong>Open-Meteo</strong> (in <strong>Data sources</strong>, behind the gear at the top right of the group, <strong>Weather</strong>, in the <strong>Sky</strong> group) reads the weather from the recording's own file (inside it, or in a file beside it: see the Files tab) and asks nobody for it any more: the values stay what they were, with the record they came from, and the fields become editable; once changed, the weather is the witness's and the record is no longer named. A recording that names a source is replayed exactly as authored and never looked up again, so a published case file reads identically offline.</p>
      <p>A lookup writes a weather keyframe at the start, at each whole hour and at the end of the
        recording, each at wherever the witness stands at that moment; the track is laid out again
        when the recording's length changes.</p>
      <p>The group has parts of its own, underlined tabs with a pictogram each (in the left column instead, when the editor has two), one open at a time like the groups
        themselves. The first three are <strong>Precipitation</strong> (its type and intensity, and the
        <strong>Storm</strong> box, which is where a weather code reports a thunderstorm, beside
        rain and hail, and which turns on the lightning and the thunder at its real delay),
        <strong>Clouds</strong>, and <strong>Wind</strong> (the direction it blows toward and its
        speed, which is what carries every cloud that has no wind of its own).</p>
      <p>The clouds are the <strong>Clouds</strong> part of this group. A looked-up sky
        arrives as three of them, the low, middle and high bands of the record; a sky the witness
        described is as many as they saw. Every number in the panel is written into the recording
        the moment it is valid, and the first edit pauses playback, so nothing is committed at a
        moving playhead.</p>
      <p><strong>Edit scope</strong> decides what an edit is about. <em>Current time</em> writes a
        weather keyframe at the playhead, or updates the one that is there: this is how a sky
        changes during the sighting — set the deck at the start, seek, set it again. <em>Whole
        sighting</em> applies the one property you change to every keyframe there is, leaving
        the others as they were, which is what you want for “it was cumulus, not stratus”.</p>
      <p><strong>Layer</strong> lists them by rank, type and base. <strong>Add layer</strong> puts a
        half-covered cumulus deck at 1 500 m for you to reshape; <strong>Delete layer</strong> removes
        the one selected. A layer keeps its identity across keyframes, so adding one at 40 seconds
        fades it in from the previous keyframe rather than popping it.</p>
      <p>Then the layer's own fields: <strong>Cloud type</strong> (cumulus, stratus, stratocumulus,
        cirrus, unknown — it shapes the tops, and a cirrus is the deck that makes haloes),
        <strong>Base</strong> and <strong>Thickness</strong> in metres above the reference ground,
        <strong>Coverage</strong> as the percentage of sky it really covers, <strong>Cloud size</strong>
        as the width of one cloud in metres — separate from coverage, so the same percentage can be
        many small clouds or a few large ones — <strong>Density</strong> (0 transparent to 2) and
        <strong>Darkness</strong> (0 white to 1). <strong>Layer wind direction</strong> and
        <strong>speed</strong> are for a deck that moves differently from the ground wind, which the
        high one usually does; left empty they mean the general wind. <strong>Pattern seed</strong>
        picks another arrangement of the same numbers, when the one drawn puts a cloud where the
        account says there was none.</p>
      <p><strong>Individual clouds</strong> is for the one the account places: the one the phenomenon
        went behind, the one that was there and nowhere else. <strong>Add individual cloud</strong>
        puts one in the layer, ahead of where you are looking, at the layer's own base. It is drawn
        as one of the layer's own — the same texture, the same edges — and differs from its
        neighbours only in standing exactly where you say, even with the layer's coverage at 0 %.
        <strong>Point at cloud</strong> turns the witness to it. <strong>Delete cloud</strong> removes
        it.</p>
      <p>Tick <strong>Select and drag clouds in the sky</strong> and the picture itself becomes the
        control: click a cloud to select it, drag to move it — in the plane facing you, so it
        keeps its distance while its bearing and its altitude follow the pointer, and it never goes
        below the ground. Untick it and clicks are the player's again. The numeric fields do the
        rest, and do it exactly: <strong>East</strong> and <strong>North position</strong> in metres
        from where the witness started, its own <strong>base</strong>, <strong>thickness</strong>,
        <strong>width</strong>, <strong>depth</strong> and <strong>rotation</strong>, its
        <strong>density</strong> and a <strong>darkness</strong> that, left empty, is the layer's.
        Keyframe it twice and it drifts, grows or darkens between the two; on top of that it rides
        the layer's wind like every other cloud.</p>
      <p>Any cloud edit takes the weather away from the record: the source is dropped and no later
        lookup may overwrite what you set. Choose <strong>Open-Meteo</strong> again as the source and the
        record's three layers come back, replacing yours. The one exception is
        <strong>Crystal alignment</strong>, offered on a cirrus layer only: no weather record
        measures it, so it stays editable with ERA5 selected. Tumbling crystals give a bare ring;
        level plates and rolling columns give sundogs, arcs and a pillar.</p>
      <p>Below sits the <strong>“Sky:”</strong> line — read-only, and not a lookup at all. A meteor
        shower is a position in Earth's orbit and a comet's orbit is a solved problem, so the date
        and the place alone decide both. It states what else was in that patch of sky: the shower
        and its rate over the sporadic background, the comet and its magnitude, any nova or
        supernova whose recorded light curve covers that night (the 🌟 button turns the witness
        towards it), whether low orbit
        was still sunlit, whether the Milky Way or the zodiacal light could have been seen at all.
        From February 2021 it also names the satellites that really crossed that sky bright enough
        to be seen, the brightest with the time of its pass on the witness's clock, and says when
        some of them were a Starlink train; the 🛰 button moves the playhead to each pass in turn,
        brightest first, and turns the witness towards it. 🌠 and ☄ do the same for the next meteor
        and for the comet. Where the instrument reaches deeper than magnitude 9, the line says the
        stars are drawn only as far as this project's catalogue goes; and a rainbow is mentioned only
        when rain was reported.
        Whether any of it explains anything is the reader's conclusion, never the file's claim.</p>
      <p><strong>Aircraft</strong>, a tab of <strong>Sky</strong>, says which aircraft a record has around the witness. adsb.lol asks for nothing. Flightradar24 asks for your own subscription and its key, typed there, which stays in the page's memory until you reload it. Each question spends credits of that subscription, usually 400 to 550 and at most about 900: one is asked when its source is chosen and again when the place or the time changes. The line under the key says how many flights were traced, within what radius and at what cost, or why the source did not answer. Only the eight nearest at the middle of the recording get a track, and how far back you can ask depends on your plan (30 days for the cheapest). The list gives each flight's type, registration, distance, direction, height in the sky and altitude at the instant on show, nearest pass first: in a bright sky an aircraft is a pixel or two, or less, so this is what says who was there. Choose one to turn the view toward it and ring it on the picture; for one that is not there yet, the recording goes to when it is. Choose it again to remove the ring, which is in no image taken of the scene. Turning the view changes nothing in the recording, and none of this is written into it: these are compatible candidates, never an identification.</p>
    </div>

    <div class="group-doc">
      <h3>Phenomenon</h3>
      <p>The phenomenon itself. Oval or polygon, colour, transparency, halo, <strong>brilliance</strong>
        (how dazzling it was — a light you cannot look at washes out the field around it, throws the
        spikes its aperture makes, and clips to white, which no halo does) and <strong>blur</strong>
        (how indistinct its edges looked). Several shapes can share one timeline — a craft, a
        trailing flame, a second object — each with its own name, and grouped, reordered or deleted
        from the canvas's own context menu.</p>
      <p><strong>Apparent width</strong>, <strong>real width</strong> and <strong>distance</strong>
        are three expressions of one relation, kept in step: edit any one and one of the other two
        follows — the one <strong>Hold</strong> pins never moves. Only the angle is the recording's;
        the real width is derived, and the distance is where the scene draws the shape, a hypothesis
        to try rather than a statement. Through an eye at 60° across a 360-pixel canvas, one degree
        is exactly 6 pixels and the full Moon about 3 — so a phenomenon 3.5 m wide at 90 m is 13 pixels
        across, not the 90 an author reaches for unaided. Getting this wrong is the single most
        common way a reconstruction ends up false.</p>
      <p>That distance is never saved with the recording, and <strong>Withdraw the distance
        hypothesis</strong> takes it back. A shape drawn inside a larger visible one
        stands at that one's distance, just in front of it, so a light on a craft stays on the
        craft.</p>
      <p><strong>Sampling rate</strong> is how often the pointer is read while recording.</p>
      <p>The selector at the top of this group, <strong>Account</strong>, says how the account is drawn and edited: <em>2D · shapes</em>, the angles the witness drew, or <em>3D · bodies</em>, what they said those were. Choosing one opens the matching part of this group, and opening a part sets the selector; a reading of an account has no shapes, and no selector. Those are the group's <strong>Shapes</strong>: what the witness drew. Its
        <strong>Bodies</strong> are what the witness said those shapes were, in 3D: each body names
        the shapes it stands for and the model it is drawn as, a built-in shape, a model of the
        catalogue, or a glTF file at an address. The address can be relative to the recording's own
        file, so a <code>sighting.json</code> and the <code>craft.gltf</code> beside it work together
        from any page; its credit (name and licence) is required before it is drawn.
        <strong>Reading title</strong>, at the top of this part, names what the recording claims — “Craft on its legs”, “April 2013: a model on a thread” — and is always offered: typing one creates the reading before any body does. <strong>+</strong> adds a body (and the reading, when the recording has none): it
        stands for the selected shape, in its direction, at the distance the scene draws it and as
        big as its apparent width makes it there, in a single keyframe at the playhead; on the ground
        at that distance when the line of sight goes into it first; with no shape, where the witness
        is looking. 🎯 turns the witness towards the body. A recording may hold only bodies: its
        last shape can be deleted. <strong>At</strong> the playhead, the body's position (from the
        witness, or in the world), size and attitude are shown as they are at that instant; editing
        one writes a keyframe there, which is how a body is given its movement: move the playhead,
        edit again. Such a keyframe states nothing else, so the body's light, flame and moving parts
        go on as before. With this part open, a body can also be taken on the picture itself: dragging
        it moves it by as much as the pointer turns (over the relief when it stands on the ground,
        at the same distance when it flies), and the wheel over it takes it nearer or further. The
        body on show is framed with handles: a corner sizes it as a whole, a side stretches it level,
        the top or bottom raises it, and the stem above turns it as the pointer goes left or right, and with Shift held pitches it
        as the pointer goes up or down and rolls it as it goes sideways.
        All of these write the same keyframe as the fields, which show where it went. A body's
        movement is stated in the file, and shown here. The picture draws the bodies, with the shapes
        beside them as outlines to read them against, whichever group is open, except in the Shapes
        part, where the shapes are drawn alone and in full.</p>
      <p>What happened in the sky while the recording runs, as facts (a laser shot, a rocket launch), is not part of the Phenomenon group but of <strong>Sky</strong>, beside the state the sky was in (precipitation, clouds, wind): it is neither the reading of the account nor decor, which outlasts the sighting. Its <strong>Beams</strong> tab lists the beams of light (a laser, a searchlight): the points of each one's path (where it leaves the emitter, any mirror, where it ends), its wavelength, power, divergence and when it is on; how bright it shows is what the air scatters of it, computed. Its <strong>Searchlights</strong> tab lists the searchlights on the ground (a skytracker, a skyrose, an event's sky beams): where each stands and how high, how many beams it sends, how bright and how wide each is and the colour of its light, and how they move (still, sweeping to and fro, a sheaf turning, a skytracker's cloverleaf), how far they lean and how often; besides its white beams in the air, each lights the base of the clouds where it meets them, a patch moving with it, which is what is seen of it from far off. Its <strong>Launches</strong> tab lists the rocket launches, their path, engine and plume. Its <strong>Lanterns</strong> tab, beside them, is a reading of the account rather than a fact: sky lanterns let go from the ground, those its lights were. Each launch states where they are let go (metres east and north of the recording's place), how many, between which seconds, how long they burn and how hot, the shapes they stand for, the wind at the ground and aloft, the air's temperature and its gusts, and the lantern itself: its light, its shape (round at the mouth and square at the top, or a balloon with a lobed top) and the colour of its paper, which tints its light; their flights are computed, each lantern climbing, drifting and going out on its own. Its <strong>Birds</strong> tab is a reading too: flocks of birds taken for what was seen. Each flock states its species, how many, its arrangement (one bird, a V, a J, an echelon, a column, abreast, a loose crowd, or a flock that flies itself), its wingbeat and way of flying, its colours and the light of a town under it, and the points of its path, on a timeline of its own as the re-entries' are; every bird's flight is computed from these, its wings beating at its species' rate. Its <strong>Drones</strong> tab is a reading as well: drones taken for what was seen. Each states its airframe (a quadcopter, a saucer-shaped "drufo" ringed with LEDs, or a fixed-wing drone), how many and how arranged (one, a loose group, abreast), which way its nose points, the wind it leans into, whether it is heard, its colour and each light its airframe carries (put out, its colour, its intensity in candela, how often it flashes and for how long), and the points of its path on a timeline of its own: two points at the same place are a hover. Its flight is computed from these: a multirotor stops where its path stops, sets off and slows down smoothly, and leans into where it goes and into the wind. Its <strong>Balloons</strong> tab is a reading too: balloons taken for what was seen. Each states its type (a hot-air balloon, a party, LED or foil balloon, round, a star, a heart or a figure, a pilot or weather balloon, a stratospheric, superpressure or infrared balloon, a solar or captive balloon, a prank balloon over candles, how many lit, or over a flare, an anti-hail balloon and the height its torch is lit at) and what of it differs from its type (the gas it is filled with, its weight), where it is let go and when, one balloon or a group (how many, over what span, how far round, how unlike their filling), the wind at the ground and one higher up, the air's temperature and gusts, a hot-air pilot's height, a captive balloon's line, a pilot balloon's lamp, and for how long its flight is computed. Its flight is computed from these: it rises by what its gas or its hot air lifts beyond its weight, swells as the air thins until it bursts or floats, and goes with the wind of each height. Its <strong>Airships</strong> tab is one as well: a blimp, a Zeppelin NT, a lightship, a tethered aerostat or a great rigid airship, its wind, its colours, its sign lit or not and its colour, a lightship's envelope lit, every light of its type, and the points of its path on a timeline of its own, as a drone's; a tethered aerostat stays at its first point, its nose into the wind. Its <strong>Kites</strong> tab is a reading too: kites taken for what was seen. Each states its type (a diamond with its tail, a delta, a box kite, or a Circoflex, a ring of Mylar a few metres across that hangs nearly still and glints) and what of it differs from its type (its sail's area, its weight), its colours, where its flier stands, how much line it is flown on and what the line weighs, when it is let out and reeled in and how fast, the wind at 10 m and one higher up, the air's temperature and its gusts along and across the wind, its LEDs lit or not, how bright and of what colour, and the paper lanterns hung on its line, how many, how far apart, how bright and how heavy. Where it flies is computed from these: where its lift, its drag, its weight and its line's pull balance in the wind of its height, weaving in the gusts, climbing as its line is let out, lower with lanterns on it, and on the ground when the wind is too light. Its <strong>Re-entries</strong> tab lists the atmospheric re-entries, each of a type picked from a list that says its nature: a meteor or a fireball, which came in by itself, or a satellite, a rocket stage or a capsule, put in orbit, whose object only is named from the satellite catalogue; a new one starts as its type usually is (distance, speed, duration, heights, pieces), to be given the path its sources establish, or where the witness saw it (where it appeared and went out, azimuth and height, and for how long), from which its path is worked out. A module can add types. Its <strong>Aurorae</strong> tab lists the aurorae of the night: how disturbed the magnetic field was (the planetary index Kp, or past 9 the GFZ's open-ended Hp), from which the oval's edge, its arcs and their brightness, and a storm's red follow, each of which can be stated otherwise (the edge from a satellite, an arc measured), and when it is on. Its light is computed along every line of sight through the upper air, green below and red above, its arcs lying along the field, so that it shows as a glow on the poleward horizon from far off, as arcs and curtains nearer, and as a corona from under it; an eye adapted to the night sees it greyer than a camera does. The <strong>Sky from the sources</strong> box, ticked by default, puts in the sky what the sources know of that date and place (the meteors of the showers and the sporadics, the fireballs a camera network recorded, the re-entries on record, the satellites tracked, the aurora the geomagnetic activity the GFZ archived implies, when none is stated); unticked, the sky holds only what the recording states. Under each re-entry, <strong>In the sources</strong> says what the records make of it, within a witness's errors (±6 min, heading ±45°, elevation overestimated, duration ×/÷3): known (a fireball of the Global Meteor Network, the object it names in the satellite catalogue, a re-entry seen coming down from near here), possible (a re-entry on record that day, somewhere along its orbit), expected and absent (a bright fireball at night in a sky the network watches, something put in orbit since 1957 that the catalogue has nothing of), impossible (in orbit before 4 October 1957), or an absence that says nothing (a faint meteor, a sky nobody watches, a date before the records), and why. A meteor is said compatible with a shower active that night when its path, traced back, passes within 20° of the shower's radiant, never surely one of its meteors; else sporadic, as most are. An empty field shows, greyed, the value in use. These are drawn whatever group is open.</p>
    </div>

    <div class="group-doc">
      <h3>Sound</h3>
      <p>Half of what makes these accounts strange is the sound — most often its absence. A
        <strong>kind</strong> (hum, whistle, rumble, crackle, or none), a <strong>loudness</strong>
        and a <strong>pitch</strong>, keyframed on the same clock as the shape: a craft sitting
        silently on the ground and heard only as it lifts off is two keyframes.</p>
      <p>The sound is <em>synthesized</em> from that description, exactly as the shape is drawn from
        its own, at no cost in bundled audio. A recording that actually captured the sound can point
        at the audio file instead. Note the difference between the two silences: <em>none</em> means
        the witness reported hearing nothing; no sound track at all means nobody was asked.</p>
      <p>Loudness and pitch glide from one keyframe to the next; the kind and the audio file change
        at the keyframe. An audio file on another site must be served to any origin (CORS), and a
        browser plays nothing until the reader has clicked the page once.</p>
    </div>

    <div class="group-doc">
      <h3>Pictures</h3>
      <p>Photographs of the place, laid over the scene so the two can be compared. <strong>Add from
        an address</strong> takes a picture served to any origin (rr0.org's case pictures are);
        <strong>Add a file</strong> embeds one from your disk in the recording, with a word about its
        weight. Give it a <strong>name</strong>, a <strong>credit</strong> and its link, say whether it
        was <strong>taken at</strong> an instant of the sighting and whether somebody <strong>drew
        on</strong> it, and set its starting <strong>opacity</strong> — the reader slides it afterwards.</p>
      <p>A <strong>video</strong> is laid over the scene the same way, and follows the timeline: state where it <strong>starts</strong>, which part of its file, and how fast (a broadcast's slow motion). Lining it up at the playhead writes a key, for its camera moves; <strong>Remove the lining up at this instant</strong> takes it back. An address must allow other sites to read it: not a YouTube page.</p>
      <p>Under a video, <strong>Objects in the video</strong> follows what moves in it, as the mcDonald UAP Toolkit does (Haqq-Misra 2026), but in this page: nothing is sent. Unfolding the section opens the analysis on the video's file and stretch; <strong>Analyse</strong> reads it, how far it has gone said over the video, which follows the frames read. Every frame is read as it was encoded; in each, the small spots that stand out from what is round them, lighter or darker as you choose, and were not there a tenth of a second before are found, then followed from frame to frame into one track per object, kept when it is <strong>seen at least</strong> as long as said (5 s by default, never longer than the stretch read). For a camera that holds a scene (a turret on an island, a tripod), <strong>Take the held scene away</strong> first removes that scene, kept lined up as it slides, so that faint points crossing it stand out. For each object it gives its rate across the picture, the beat of its light and of its size with their spectrum (a bird's wingbeat is a narrow peak), and what is known of the camera and the scene turns pixels into metres: the field across, a thing of known length, distances supposed, or the speed and height of a camera on an aircraft. Each object takes one line of the measures, sorted by any column: how long and in how many frames it was seen, its rate, its light, its size on the screen, and, once the world is known, its size, distance and speed in it; its colour names its line in the spectrum, dashed, dotted, then dash-dotted past the eighth. The analysis is handed out as a page standing on its own (<strong>Report (HTML)</strong>), as its data (<strong>Data (JSON)</strong>) or printed (<strong>Print / PDF</strong>). <strong>Add to the account</strong> makes each object a shape of the account, where its pixels point from the video's lining up at each instant (every tenth of a second), its size the angle its pixels span, its first direction and size marked <em>measured</em> with the video named (undoable). A reading is then held to the instrument there: a direction to its error, a size to what it resolves at the field framed, and a size no larger than that is a bound only. Line the video up on the scene and lay it at the instant it shows first.</p>
      <p>Under each picture or video, <strong>File metadata</strong> shows everything its file says of itself: the device and its settings, the software, the dates, the position, a video's tracks and the steadiness of its frame rate. A warning comes first when the file says the picture was generated or made up of generated parts (an IPTC digital source type, an image or video generator named in a field, a generator's settings left in a PNG); it also says when Content Credentials (C2PA) are there, without checking their signature, and when no field names a device. None of this proves a picture genuine or fake: these fields can be written by anyone, and most pictures shared on social networks have lost them.</p>
      <p>While this group is open the canvas belongs to the selected picture, its frame dashed in
        blue: <strong>drag</strong> on it to turn it (a drag outside it still turns the witness),
        <strong>wheel</strong> to change its field, or type
        <strong>heading</strong>, <strong>pitch</strong>, <strong>roll</strong> and <strong>vertical
        field</strong>, or <strong>use the witness's pose</strong> as a start. To measure rather than
        eyeball, <strong>Add a landmark</strong> arms two clicks: a detail on the picture, then the same
        detail in the render. Two landmarks turn the picture to fit them, three or more fit its field
        too; each has a name and a residual, green within a degree, orange within three, red beyond,
        and either end of one can be dragged. On a video, a landmark belongs to the frame it was named on: only that instant's are listed and fitted, lining the video up there. <strong>Adopt as the witness's pose</strong> then writes
        the fitted heading, pitch and roll into the pose at the playhead as a measurement, with its
        provenance. <strong>Street-level pictures nearby</strong> asks Panoramax for pictures taken
        within 300 m of the witness's spot, each arriving already lined up in heading.</p>
      <p>Under a photo, <strong>Look for ghosts</strong> searches it for the ghosts of the lens: the
        faint copies of a bright light that a lens's glass sends back, each on the far side of the
        lens's axis from its light, as far from it, whatever its shape: a point, a lamp's large pale
        disc, a lit front upside down. Each ghost found is ringed on the picture, where it stands over
        the scene (so a ghost's light can be seen to be a lamp of it), and joined to its light by a dotted
        line through the axis; the sentence under it says how many, and how sure: a single small one
        can be chance, several on one axis, or one whose whole shape matches its light's, hardly. A
        ghost whose light is outside the picture (the Moon just out of frame) cannot be told from it. When that axis is not the picture's
        centre, the picture was cropped. <strong>Hide ghosts</strong> takes them off the scene, to see the picture under them, and <strong>Show ghosts</strong> brings them back. The picture must be readable: a file of yours always is, an
        address only if its site allows it. The search, and what it needs, are loaded only when you
        ask for it, as is everything that handles pictures: a recording without any loads none.</p>
      <p><strong>The witness's map</strong>, inset in the scene, is drawn on today's photograph of the ground. Hover it: a menu beside its zoom buttons lays it on another map when there is one of the place, the IGN's aerial photographs from 1950 on in France, the USGS's topographic maps in the United States. The one you choose is kept in the recording, and its period stays written on the map: Socorro (1964) opens so on the 1959 sheet, where the dirt track the patrol car took is drawn.</p>
      <p><strong>Maps</strong> adds others to that menu, from any service that serves tiles: give a <strong>name</strong>, a <strong>period</strong>, the <strong>address of the tiles</strong>, with <code>{z}</code>, <code>{x}</code> and <code>{y}</code> where the zoom, the column and the row go (or <code>{bbox-epsg-3857}</code> for a WMS service), and a <strong>credit</strong>. Tick <strong>Shown when the map opens</strong> to have the map open on it. The service must let other sites read its tiles, and a key written in the address can be read by whoever receives the recording. An image given there instead, from your disk or at an address, joins the images on the map, to be placed.</p>
      <p><strong>Images on the map</strong> lays a picture of yours over whichever map is shown: a plan published in a review, a sketch, a scanned map. Give a file, which is kept inside the recording, or an address; then <strong>Place it on the map</strong> and drag it to move it, drag its yellow corner to size and turn it. Its centre, its width on the ground, the direction of its top and its opacity can be typed too. Its credit is listed with the others. Before sharing the recording, make sure you may publish the picture.</p>
      <p><strong>Investigator's lines (KML, KMZ, GeoJSON)</strong> reads a Google Earth file, or the GeoJSON every GIS writes (QGIS, PANs Detector), and adds what it
        draws: lines of sight, axes, outlines and markers, with their names, colours and heights. They
        are drawn over the scene and on the map in their own colour, dashed on the map, as the
        investigator's and not the reconstruction's: nothing is fitted to them, and each is credited to
        the file it came from until you say better. Rename one, set its <strong>source</strong>, or
        delete it; the player offers a button to hide them all. Names stand beside what they name, in the scene as on the map; the map widens to frame what lies near the witness (a line running off to the horizon is left to run off), and each source is listed in the credits. GPS tracks (<code>gx:Track</code>) are read as lines. A GeoJSON that names a coordinate system other than WGS 84 is refused rather than read as degrees: reproject it to EPSG:4326 first.</p>
      <p>A picture holds from one point only, so lining it up also records <em>where</em> it was
        lined up from: the witness's position at the playhead. Playing, it fades out as the witness
        walks away from that point (fully shown within 2 m, gone beyond 20 m) and back in as they
        return, rather than show a comparison that no longer holds.</p>
    </div>

    <div class="group-doc">
      <h3>Files</h3>
      <p>The files the recording is made of, picked one at a time above the tab: the recording itself, and each annex it carries as a snapshot beside it (relief, photograph of the ground, roads, water, railways, crops, air aloft, map photograph; see <code>snapshots</code> in the format). The picker names each file only by what it holds; where it is shows in its file field: an address, which you can replace with a file of yours or another address. Giving an annex the recording's own address keeps it inside the recording, whose text is then shown under it with the annex's section highlighted; an address where there is no file yet is where Save will write it. An annex says when and from whom it was taken, with <strong>Refresh</strong> to take it again, <strong>Save</strong> to have its file, and its text to edit when it is JSON. The weather, the place, the night sky and the scenery are among them too, inside the recording or in a file of their own. Whatever is picked, <strong>Save</strong> gives its data. Every source the editor or the scene would ask (the place's geocoder, the night sky's atlas, relief, imagery, roads, water, railways, crops, air aloft, weather) is picked in its group (Location, Environment, Sky), one kind of data at a time (<strong>Data</strong>, then its source), between the service asked live and <strong>File</strong>. <strong>File</strong> reads that data from the recording's files and links to its item here; a file not taken yet is taken at once. Nothing is kept unless you ask: once the scenery of a place has come, the editor asks which groups of data to keep in the observation, each checked; <strong>Keep the selection</strong> takes them now, and the others are asked again at every play, for a lighter file that benefits from the sources' updates. The decor objects the survey gave (buildings, trees, street furniture) are among them: left live, only those you changed are saved, and the others are asked of the survey again at every play; if it no longer gives one the observation names, the scene says so.</p>
      <p>The recording itself. <strong>Load sighting file</strong> brings an existing recording in, <em>from your disk</em> or, a click on these words, <em>from an address</em>, and <strong>Save</strong> hands you the file. <strong>Export KML</strong> hands you a Google Earth file instead, holding what the reconstruction has that a map can take: where the witness stood, their path when they moved, the direction stated for each phenomenon at each keyframe, where a reading places what would have been seen, and the traces brought in, given back as they came. Open it in Google Earth or in QGIS and lay it over your own geometry. A line of sight is a direction and nothing else, so it is drawn at a conventional five kilometres that its own description calls conventional: read its bearing, not its end. Heights are counted from the ground the witness set off from, which the file states. <strong>Export GeoJSON</strong> writes the same thing in the format every GIS reads: WGS 84 with no <code>crs</code> member, as RFC 7946 requires, each feature saying which group it belongs to and what its heights are counted from, since GeoJSON has folders for neither. A dot after this tab says the recording holds changes not saved; loading another file or address while it does asks first. Under them,
        the same recording as JSON text, kept in step both ways: what you change in the form or on
        the render appears in it, and a text that parses becomes the recording as soon as you stop
        typing (the playhead stays where it was). A text that does not parse is flagged on its own
        line and changes nothing until it does.</p>
      <p>The editor knows the format: <kbd>Ctrl</kbd>+<kbd>Space</kbd> lists the keys an object can
        take, with what the model says of each, and the words a key accepts. It is fetched only the
        first time this group is opened, so it costs nothing to those who never leave the form.</p>
      <p><strong>Modules</strong>, the last item of the picker, adds what others publish: imagery, relief, 3D models, a source of weather, an event of the sky. Paste a module's address and press <strong>Add</strong>: your modules stay in this browser, can be turned off or removed, and can be saved to a file to load elsewhere. <strong>Named by this recording</strong> says the recording needs it. <strong>Check</strong> tries a module against what UFO@home expects of it and says what is wrong and what it could not try, asking its services with the recording's place and date; it says nothing of its data being right, or of it being safe. See <a href="/docs/modules/">how to add your own</a>.</p>
    </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Point at anything and it names itself</h2>
    <p>Hovering the scene names what is under the pointer. A star gives its name, and with <kbd>Alt</kbd> held its
      magnitude and how high it stood — “Venus, mag −4, 8° above the horizon” answers a report of a bright light
      near the horizon on its own, where a bare name would not. The Sun, the Moon, the planets and
      any comet up that night answer the same way, and so does everything in the environment: a
      building, a tree, another witness. With <kbd>Alt</kbd> held, an object of the environment also
      says its size and how far it stands from the eye (“Tree 19 — 2 × 2 × 11.8 m, 540 m away”):
      the measure is taken only then.</p>
    <p>What the ground hides does not answer. A star behind a hill is as unseeable as one below the
      horizon, so neither is offered — a reconstruction is not a list of what is in the sky, it is
      what could have been seen from where the witness stood.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Rules worth knowing</h2>
    <div class="prose-wide">
      <ul class="plain">
        <li><strong>A keyframe is held, not faded.</strong> A shape left out of a later keyframe
          stays as it was; one whose first keyframe is at five seconds is already painted, in that
          state, from zero. To make something stop being visible, keyframe it at transparency 1.</li>
        <li><strong>Declared outranks deduced.</strong> “It went into a cloud” is stated by the
          witness, never worked out by geometry — this format describes an appearance on a field of
          view, not a position in space, so nothing in it <em>can</em> know whether cloud came
          between them.</li>
        <li><strong>Paused is paused.</strong> Falling rain, twinkling stars, lightning, lens flare,
          ambient sound — all stop with the player. A paused replay is one instant of a sighting;
          weather still going on over it would be your own room, not the witness's evening.</li>
        <li><strong>Out of sight, nothing runs.</strong> A scene scrolled past, or in a panel that is
          closed, draws and computes nothing, and a replay that was playing is paused. It is
          drawn again when it comes back, and the play button starts the replay again.</li>
        <li><strong>Nothing is invented.</strong> Where a record does not exist — before 1940 for
          the weather, before 1957 for satellites, orbital elements before 2021 — the field
          stays editable and the interface says which of the two it is.</li>
              <li><strong>The text and the picture follow each other.</strong> While the Files group is open, putting the caret in a decor object or a shape of the text selects it on the picture, and selecting one on the picture selects its lines in the text (the group stays open: the text has the priority over the panel of what you click). The lines changed since the recording was loaded, or last saved or exported, have a blue bar in the margin and a light tint. <kbd>F7</kbd> goes to the next changed zone, <kbd>Shift</kbd>+<kbd>F7</kbd> to the previous one. What you edit, or undo, on the form or the picture is shown the same way in the text, whether it has the focus or not. <kbd>Ctrl</kbd>+<kbd>F</kbd> (<kbd>Cmd</kbd>+<kbd>F</kbd>) searches the text, and replaces.</li>
              <li><strong>Everything can be taken back.</strong> <em>Undo</em> and <em>Redo</em>, at the top right of the editor (in a case, on the right of the event open's head), or <kbd>Ctrl</kbd>+<kbd>Z</kbd> and <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>, step back and forward through what you changed, in any group and on the render. The history is that of the Files group's text editor, loaded the first time you touch anything, and forgotten when another recording is loaded. Deleting something (a shape, a decor object, a named moment), by its bin or with <kbd>Delete</kbd> or <kbd>Backspace</kbd>, asks nothing: undo puts it back.</li>
      </ul>
    </div>

  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>What Save gives you</h2>
    <div class="prose-wide">
      <p><strong>Save</strong> gives you a JSON file. That file <em>is</em> the whole recording —
        there is no account, no database, and no copy kept here. Host it wherever you like. What is
        in it, field by field, is on <a href="/docs/format/">the sighting file</a>'s page.</p>
      <p>What to do with it next has its own pages, with examples you can run and copy:
        <a href="/docs/share/">sharing a sighting</a>, which is a link to send or two lines of
        HTML in a page of your own, and <a href="/docs/format/components/">the components</a>, if you want
        to choose which one that page loads.</p>
    </div>
  </div>
  </section>
`
  }

  private fr(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">L'éditeur</p>
    <h1>Enregistrer une observation.</h1>
    <p class="lede">Tout ce qui suit est en état de marche. Rien de ce que vous faites ici n'est
      envoyé nulle part : l'enregistrement n'existe que dans votre navigateur jusqu'à ce que vous
      appuyiez sur <strong>Sauver</strong>, qui vous remet le dossier et ses observations, des fichiers qui sont les vôtres.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded">
      <rr0-case-editor id="editor" in-place></rr0-case-editor>
    </div>
    <p class="small">Pour l'ouvrir sur un enregistrement ou un dossier existant : ajoutez <code>?file=</code> suivi de son adresse complète, commençant par https:// (<code>?sighting=</code>, son ancien nom, fonctionne toujours) — par exemple
      <a id="sighting-edit" href="/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>,
      qui se rejoue à <a id="sighting-play" href="/play/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/play/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>.</p>
    <p class="small player-status is-error" id="file-refused" hidden>Seule une adresse complète, commençant par https://, est ouverte ici.</p>
      </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2 id="case">Un dossier, et ses observations</h2>
    <p>L'adresse peut être le <code>case.json</code> d'un dossier. L'éditeur montre alors <strong>le dossier</strong> en haut, les événements qu'il contient dessous, et l'événement qu'on y ouvre dans l'éditeur de son type. <code>&amp;track=</code> nomme l'enregistrement sur lequel il s'ouvre.</p>
    <ul class="plain">
      <li><strong>Le dossier</strong> dit son titre en haut, avec <em>Rapport</em>, <em>Lire</em>, <em>Partager</em> et <em>Sauver</em> à côté ; en tête de ses événements viennent son <em>Titre</em>, sa <em>Date</em> (le même sélecteur, le même qualificatif et le même texte EDTF que le début d'une observation) et son <em>Identifiant</em>.</li>
      <li>Deux onglets, chacun avec son pictogramme, comme l'éditeur d'un enregistrement : <strong>Événements</strong> et <strong>Fichier</strong>. L'onglet Fichier montre <code>case.json</code> en texte, qu'on peut modifier (ce qui se lit comme un dossier est aussitôt le dossier, ce qui ne se lit pas encore est signalé et laisse le dossier comme il était), charger depuis un fichier JSON ou une adresse à la place du dossier ouvert (avec une question d'abord si des changements ne sont pas sauvés), et sauver. Ses clés sont complétées d'après la description propre au dossier, <a href="/case.schema.json"><code>case.schema.json</code></a>, générée depuis le type comme celle d'un enregistrement.</li>
      <li><strong>Événements</strong> est l'historique du dossier : une carte pour chaque chose qu'il contient, dans l'ordre du temps — les comptes rendus des témoins (« Observation de Q. B. »), les lectures qu'on en fait, chacune un enregistrement à part, et les entretiens (« Interview de Q. B. »). Des pastilles au-dessus de la liste montrent ou cachent chaque type, avec combien le dossier en contient, et le bouton à côté d'<em>Ajouter un événement</em> regroupe les lectures sous l'observation qu'elles lisent, repliées ou non (un choix mémorisé, le même que celui du lecteur de dossier). Une carte ouvre son événement, et ce qu'on a changé dans les autres est conservé. Si la largeur le permet, la liste reste à gauche à côté de l'événement ouvert, qu'elle met en évidence : la poignée sur son bord redimensionne sa colonne (un double-clic lui rend sa largeur, qui est mémorisée), jusqu'à n'en garder que les repères des événements. Plus étroit, l'événement prend la place de la liste, et <em>Dossier</em> y ramène. L'événement ouvert dit son type au-dessus de son titre, avec <em>Annuler</em> et <em>Rétablir</em> à sa droite. Un compte rendu ou une lecture s'ouvre dans l'éditeur d'un enregistrement ; un entretien, qui n'est pas un enregistrement, s'ouvre dans un <code>&lt;rr0-interview-editor&gt;</code> : son titre, les témoins avec qui il a eu lieu (à cocher parmi les témoins du dossier, au moins un, parfois plusieurs), quand, par quel moyen (face à face, téléphone, visioconférence, chat, mail, courrier), qui l'a mené (un ou plusieurs enquêteurs) et sa description. Comme l'éditeur d'un enregistrement, il est découpé en groupes, ici trois. Le <em>Résumé</em> contient ce qui précède. Les <em>Échanges</em> présentent l'interview comme un dialogue : qui a dit quoi, avec le moment de chaque prise de parole en infobulle. Un passage retiré du fichier publié y est noirci, et la raison du retrait est en infobulle. Un passage qui raconte un moment de l'observation porte un lien qui montre l'observation à ce moment ; en retour, l'observation liste ces passages sous elle, chacun avec un lien vers l'interview. Le <em>Fichier</em> contient la transcription de l'interview et l'adresse de son fichier, en texte que l'on peut modifier, charger depuis un fichier ou une adresse, et sauver. Le fichier contient tout ce que montre le résumé, et les deux restent identiques, quel que soit celui qu'on modifie.</li>
      <li>L'<strong>identifiant</strong> d'un événement dans le dossier, par lequel une lecture ou une interview le désigne, ne se saisit pas dans l'éditeur. Un événement auquel le dossier n'en donne pas en reçoit un : celui que son enregistrement donne à son témoin, sinon un identifiant tiré de son titre (<code>observateur-a-nassau</code>), sinon du nom de famille du témoin (<code>trent</code>), suivi de <code>-2</code>, <code>-3</code>… s'il est pris. Il ne se change que dans l'onglet <em>Fichier</em>, dans <code>case.json</code>, avec les lectures et les interviews qui le désignent. Il est fait de lettres, de chiffres, de tirets et de soulignés, et aucun autre événement du dossier ne peut le porter ; une lecture qui désigne un identifiant qu'aucun événement ne porte est signalée dans l'onglet Événements.</li>
      <li><strong>+ Ajouter un événement</strong> ouvre, sous le bouton, ce que sera l'événement : son <em>Type</em>, puis ce que ce type demande. Une <em>Observation</em> est un enregistrement, vierge, depuis un fichier ou depuis une adresse, avec son témoin et sa date. Une <em>Lecture</em> demande de quelle observation elle est la <em>Lecture de</em>, son titre et son <em>Enquêteur</em> ; elle est datée du jour, ce qui ne se change pas, et le dossier la liste marquée <code>interpretationOf</code>. Vierge, elle commence comme une copie de toute la scène du compte rendu qu'elle lit. Une <em>Interview</em> se décrit sur place : avec quel témoin (un des témoins du dossier), un titre et qui l'a menée ; l'adresse de sa transcription se renseigne ensuite. Échap ou un clic à côté le referme.</li>
      <li>L'onglet <strong>Analyse</strong>, à côté des événements (une icône à lui sur le lecteur de dossier), rassemble ce qui porte sur tout le dossier, chargé seulement quand on l'ouvre : les lectures comparées, les hypothèses pesées, ce qu'en font les outils de vos modules (une orientation statistique, par exemple : chaque valeur transmise, et d'où elle vient), et le rapport. <strong>Rapport</strong> exporte un rapport du dossier : les indications de chaque témoin et ce sur quoi elles reposent, les lectures comparées, les valeurs supposées, constats et sensibilité de chaque lecture, et une figure du ciel de chaque témoin avec l'endroit où chaque lecture place le phénomène. En page autonome (<em>HTML</em>), imprimé ou enregistré en <em>PDF</em> par le navigateur, en données (<em>JSON</em>, avec tous les résultats calculés) ou en tableaux pour un tableur (<em>CSV</em>, dans un zip). Il est établi d'après le dossier tel qu'il est en cours d'édition.</li>
      <li>La carte de chaque lecture dit sa <strong>sensibilité</strong>. D'abord, combien des indications du témoin elle reproduit (seulement les directions et tailles que l'enregistrement attribue au témoin, jugées avec l'incertitude d'un témoin). Puis, quand on la déplie, de combien chaque valeur qu'elle a supposée peut être décalée avant que la lecture reproduise moins d'indications, comparé à l'incertitude de cette valeur : <em>marge suffisante</em> ou <em>réglage fin</em>. Dans l'onglet <strong>Analyse</strong>, <strong>Lectures comparées</strong> met les lectures côte à côte, regroupées par hypothèse (une même hypothèse pouvant valoir pour plusieurs témoins), avec le nombre de valeurs que chacune a supposées, la meilleure d'abord (celle qui reproduit le plus, et le plus solidement), ou triées par la colonne dont on presse l'en-tête, à nouveau dans l'autre sens ; le lecteur de dossier montre la même chose. La nuit, un corps qui porte des feux est mesuré par la lumière qu'ils font dans l'œil, d'après les tailles d'étoiles de Tycho Brahe prolongées au-delà, une loi contestée que la sensibilité signale.</li>
      <li><strong>La carte d'une lecture dit à quoi elle a été confrontée</strong> : chacun de ses constats avec sa marque (✓ tient, ✗ échoue, ? non testable), et sa carte en rouge quand elle contredit ce qui est établi, en orange quand elle n'est pas tranchée, en vert quand tous ses tests tiennent, sans couleur tant que personne ne l'a testée. Outre les constats qu'elle écrit (<code>findings</code>), l'éditeur la confronte de lui-même à son compte rendu. Il vérifie que sa date et son lieu restent dans la marge connue de ceux du compte rendu (la <code>range</code> d'une valeur). Il vérifie aussi que son Soleil, qui découle de sa date, de son heure, de son lieu et de son cap, éclaire la scène comme le montre l'image (<code>lighting</code>). Dans une lecture, le sélecteur de date ne propose donc que les dates de cette marge ; une date ou un lieu saisis en dehors y sont ramenés ; une heure que la lumière exclut est ramenée à l'heure permise la plus proche ce jour-là ; et ce qui contredit encore le compte rendu marque son champ en rouge, avec la raison. Une lecture qui dit comment le phénomène s'est retrouvé dans l'image (<code>mechanism</code>) est placée dans sa CONFIGURATION LA PLUS FAVORABLE, et c'est là qu'elle est mesurée : une tache est posée là où elle reste au plus près du phénomène tout au long, une goutte est poussée dans le sens qui le suit le mieux, un reflet est calculé pour la position du Soleil (parmi celles que permet le compte rendu) qui le pose au plus près. L'écart qui subsiste est un constat calculé plutôt qu'écrit, et c'est cette configuration que la scène montre.</li>
      <li><strong>Le cadenas</strong>, dans le coin de la carte d'un événement, gèle l'événement, et l'icône à côté le clone (un enregistrement seulement : réentendre un témoin, c'est tenir une autre interview). Gelez une reconstitution dès qu'un travail s'appuie DESSUS : une interview tenue pour savoir ce que le témoin en pense, une hypothèse confrontée à elle. On ne peut alors plus rien y saisir ni la supprimer ; une note au-dessus de son éditeur dit pourquoi (avec <em>Dégeler</em>), et sa carte porte <em>Gelé</em> avec un bord atténué. Ce que l'éditeur tenait y est écrit d'abord, pour que le gel garde ce qui est à l'écran et non ce qui était au fichier. <em>Cloner</em> la copie sous un identifiant à elle et ouvre la copie, qui est celle qu'on continue ; l'original reste tel quel, gelé s'il l'était, ce qui est toute la raison d'un clone. Le clone d'une lecture garde ce qu'elle lit et de qui elle est.</li>
      <li>La <strong>corbeille</strong>, dans le même coin, retire cet événement du dossier, après confirmation ; le fichier d'un enregistrement n'est pas supprimé. Une observation qu'une lecture lit encore ne peut pas être retirée : supprimez d'abord ses lectures. Un dossier garde au moins un enregistrement.</li>
      <li><strong>Sauver</strong>, en haut du dossier, n'est actif que s'il y a quelque chose à sauver. Il écrit un zip du dossier et de chaque observation à côté ; la flèche à côté ouvre son option, <em>Sauver aussi les observations</em>, qui, décochée, n'écrit que <code>case.json</code>. Le <em>Sauver</em> de l'onglet Fichier pose la même question.</li>
      <li><strong>Lire</strong> montre ce qu'on édite tel qu'un lecteur le voit, à la place de l'éditeur, sans rien sauver : le crayon du lecteur ramène à l'éditeur tel qu'on l'a laissé, son historique et l'événement ouvert compris.</li>
      <li>Tout est dans un dossier, même une seule observation. Un enregistrement ouvert seul (un fichier, une adresse) s'ouvre dans un dossier créé autour de lui, et un démarrage à vide est un dossier avec une observation vierge. Un enregistrement lu depuis une adresse y reste, sous son propre nom, et le dossier se place à côté : ses adresses relatives (un modèle, une image) gardent leur sens, et <em>Partager</em> donne cette adresse tant que le dossier ne contient rien d'autre. Il n'y a rien à sauver tant que rien n'a changé ; sauvé, l'enregistrement part avec le <code>case.json</code>.</li>
      <li>Un point ● après le dernier onglet de l'observation dit que l'observation ouverte contient des modifications non sauvées ; <em>Sauver</em> actif dit que le dossier en contient. Tant que c'est le cas, l'éditeur demande confirmation avant que la page soit quittée ou l'enregistrement remplacé.</li>
    </ul>
    <p>C'est <code>&lt;rr0-case-editor&gt;</code>, qui contient l'éditeur d'un enregistrement et le lui présente un à la fois.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 id="manual">Trois gestes pour un premier enregistrement</h2>
    <ol class="steps">
      <li>
        <h3>Dire quand et où</h3>
        <p>Remplissez la <strong>Position</strong> du témoin et la <strong>Chronologie</strong>. C'est là que le ciel
          apparaît : le Soleil, la Lune et sa phase, les planètes, les étoiles de cette nuit-là — et
          le relevé météo de cette heure-là est cherché tout seul. Commencer par là, c'est dessiner
          sur le ciel réel plutôt que sur un canevas vide.</p>
      </li>
      <li>
        <h3>Dessiner</h3>
        <p>Ouvrez le groupe <strong>Phénomène</strong>. Ajoutez une forme avec le <strong>+</strong> de sa liste : un <em>ovale</em>, un <em>polygone</em> ou une forme toute faite (triangle, soucoupe, cigare, chevron, lumière). Puis
          réglez couleur, transparence, halo, éclat et flou des contours. Les poignées sur le canevas
          en donnent la taille ; les sommets d'un polygone s'ajoutent, se déplacent et se
          suppriment un par un.</p>
      </li>
      <li>
        <h3>Lui donner un mouvement</h3>
        <p>Placez la tête de lecture à un instant de l'observation et mettez la forme là où elle
          était alors : glissez-la, dimensionnez-la avec ses poignées ou modifiez ses champs. Chacun de
          ces gestes écrit une <strong>image clé</strong> à cet instant. Recommencez à un autre instant et
          la lecture passe de l'un à l'autre en interpolant : deux ou trois suffisent souvent pour une
          ligne droite ou une dérive lente. Pour un trajet que deux images clés ne dessineraient pas,
          appuyez plutôt sur <strong>Enregistrer</strong> et déplacez le curseur sur le canevas le long
          de ce trajet, puis <strong>Arrêter</strong> : la lecture rejoue le geste sur la durée
          <em>réelle</em> de l'observation, donc cinq minutes de lecture pour une observation de cinq
          minutes, pas la seconde qu'a duré le geste.</p>
      </li>
    </ol>
    <p class="small">Sous la barre de lecture, un trait marque chaque image clé de ce que le groupe
      ouvert modifie (les formes sélectionnées, le témoin, la météo, le son ; toutes depuis les
      autres groupes), et un trait ambre plus haut chaque moment nommé. Un appui à quelques pixels de
      l'un d'eux tombe exactement dessus, la barre le nomme sous le pointeur, et
      <strong>◂◆</strong> / <strong>◆▸</strong> vont au précédent ou au suivant : on modifie ainsi
      une image clé existante au lieu d'en créer une nouvelle à quelques millisecondes.</p>
    <p class="small">Une bande d'étiquettes sous le rendu énumère tout ce que l'enregistrement
      affirme réellement — et rien d'autre. Cliquez-en une pour aller au champ dont elle vient. Une
      valeur fournie par une source de données plutôt que par vous est signalée comme telle.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Les dix groupes</h2>
    <p class="lede prose-wide">Un seul panneau s'ouvre à la fois, pour que le rendu reste à l'écran
      pendant que vous éditez.</p>
    <p class="prose-wide">Les groupes sont les onglets de l'éditeur (sous le rendu en une colonne, sur toute sa largeur en deux), chacun avec son pictogramme, soulignés de la couleur de leur état :
      vert quand le groupe est complet, orange tant qu'il y reste quelque chose à renseigner, rouge quand quelque chose y est faux. Si la
      largeur le permet (l'écran d'un ordinateur), l'éditeur a deux colonnes : à gauche, les titres des sous-sections du groupe ouvert,
      chacun avec son pictogramme ; à droite, le rendu et, dessous, la sous-section choisie à gauche, seule. Un groupe en parties (Ciel,
      Phénomène) y liste plutôt ses parties. La poignée sur le bord de cette colonne la redimensionne (un double-clic lui rend sa largeur,
      qui est mémorisée), jusqu'à n'en garder que les pictogrammes. Plus étroit, chaque sous-section est montrée repliée sur son titre, qui
      l'ouvre, et un champ vers lequel on vous envoie ouvre la sienne. Les réglages les moins courants d'une sous-section attendent à sa
      fin, sous <em>Plus de réglages</em>.</p>

    <div class="group-docs">
      <div class="group-doc">
      <h3>Résumé</h3>
      <p>Énoncer ce dont il s'agit :
        <strong>identifiant</strong>, <strong>description</strong>, <strong>mots-clés</strong>.
        L'identifiant est celui de ce compte rendu, le jour puis qui a vu
        (<code>1964-04-24-ZamoraLonnie</code>) ; un enregistrement ne nomme pas son dossier, c'est
        <a href="/docs/format/#several-observers-the-case">le dossier</a> qui nomme ses comptes rendus
        et donne à une page son sélecteur de témoin.</p>
    </div>

    <div class="group-doc">
      <h3>Témoin</h3>
      <p>Qui a livré le récit — et, tout aussi important, <strong>à travers quoi il a
        observé</strong>. Un œil n'est pas un objectif : à l'œil nu un angle reste un angle, un
        appareil le projette en <code>f·tan θ</code>, et les deux dessinent des images réellement
        différentes. Choisissez un appareil : sa <strong>focale</strong>, son
        <strong>diaphragme</strong>, son <strong>temps de pose</strong> et sa <strong>mise au
        point</strong> deviennent accessibles, chacun désactivé si l'appareil l'imposait, car le
        propriétaire d'un appareil à mise au point fixe n'avait rien à choisir. Les instruments
        anachroniques à la date de l'observation ne sont pas proposés, sauf celui que l'enregistrement
        nomme déjà, gardé et signalé. Un appareil qui enregistre prend aussi sa <strong>sensibilité</strong> (ISO) : vide, un téléphone la règle lui-même ; indiquée, elle est réglée à la main, comme en mode manuel. Et la <strong>mesure de la lumière</strong> d'un téléphone dit comment il a lu la lumière : la moyenne de toute l'image (anciens téléphones, caméscopes), qui brûle en blanc une lumière vive dans une image sombre, ou en protégeant les hautes lumières (téléphones récents, par défaut), qui garde orange une lanterne à vingt mètres et assombrit le reste de la nuit.</p>
      <p><strong>Pellicule</strong> : pour un appareil qui en prend une, la liste propose celles de son format, celles qui n'étaient pas en vente l'année de l'enregistrement étant grisées avec leurs dates. Une pellicule donne la sensibilité et la réponse à la lumière, noir et blanc compris. La liste ne contient que ce qu'une source date : une pellicule absente est une pellicule que personne n'a encore cherchée. <strong>Caméra 35 mm, vue à la télévision</strong> ajoute ce qu'ajoute une telle copie : contraste, flou, poussières, tremblement et grain.</p>
      <p>Le cadre d'un appareil est inscrit dans la zone de rendu à ses propres proportions, bandes noires
        comprises, et son champ devient celui par défaut ; l'œil, ou un appareil de modèle inconnu,
        est dessiné en 16:9 avec un champ vertical de 60°. Changer d'instrument reprojette les formes :
        elles gardent leurs angles, donc se déplacent autant qu'elles changent de taille. Le temps de
        pose reste dans ce que permettait l'appareil (de 1/1000 à 8 s pour un appareil inconnu, 10 s
        pour un téléphone) ; seuls les reflex 24×36 ont une pose B, jusqu'à une heure. Une pose longue
        est dessinée d'emblée telle que la montrait le viseur, puis s'accumule en photographie à
        mesure que la scène se pose.</p>
      <p>Le <strong>roulis</strong> est ici et non avec le lieu, parce qu'il dit comment l'appareil
        était <em>tenu</em> — un appareil de travers, une tête penchée — et non où se tenait le
        témoin.</p>
      <p>Un appareil qui enregistre une image y pose les <strong>reflets de son objectif</strong> sur chaque lumière : des copies plus
        faibles et floues sur la droite qui passe par le centre de l'image, symétriques par rapport à lui pour le reflet principal d'un
        téléphone. Sous l'instrument, <strong>À travers</strong> dit ce qu'il y avait devant l'objectif (un filtre, une vitre, un pare-brise,
        chacun ajoutant un reflet ou un double de chaque lumière), et <strong>Gouttes sur le verre</strong>, <strong>Buée</strong> et
        <strong>Saleté</strong> (de 0 à 1) ce qu'il y avait sur ce verre, chacun diffusant un halo autour de chaque lumière. Laissées vides,
        les gouttes suivent la pluie ou la neige de la météo, sauf si <strong>À l'abri de la pluie</strong> est coché. Pointer un reflet
        dans l'image nomme la lumière dont il vient et trace le chemin jusqu'à elle ; Alt enfoncé, une goutte sur le verre se nomme elle-même plutôt que ce qui est derrière.</p>
      <p>Un appareil <strong>thermique</strong>, la <strong>Tourelle thermique aéroportée</strong> (la tourelle de capteurs d'un drone ou d'un avion, telle que la montrent les vidéos PURSUE), enregistre la température des choses plutôt que leur lumière, et l'image est dessinée par une passe à elle, chargée seulement pour lui. Sa sensibilité, son film et sa mesure de la lumière sont masqués : <strong>Gain</strong> et <strong>Polarité</strong> les remplacent, chacun celui de l'appareil si on le laisse ainsi. Le gain est <em>automatique (linéaire)</em>, une droite par la moyenne de l'image qui la suit, <em>égalisé (plateau)</em>, qui montre quelques kelvins à l'intérieur du sol aussi bien que la marche vers le ciel, ou <em>manuel</em>, avec un <strong>Niveau</strong> (la température en gris moyen, celle de l'air en surface si vide) et une <strong>Plage</strong> (les kelvins du noir au blanc, 20 si vide). <em>Blanc chaud</em> montre plus clair ce qui est plus chaud, <em>noir chaud</em> ce qui est plus froid. La scène est dessinée aux températures de l'air et de la mer de la météo (<code>temperatureC</code>, <code>seaSurfaceTemperatureC</code>), le Soleil chauffant ce qui lui fait face ; une image thermique n'a ni reflets fantômes ni ombres.</p>
    </div>

    <div class="group-doc">
      <h3 id="location">Position du témoin</h3>
      <p>Il n'y a pas d'onglet Lieu : un témoin qui se déplace n'a pas un seul lieu. Où était un témoin, c'est la section <strong>Position</strong>
        de l'onglet <strong>Témoin</strong>, pour le témoin choisi dans sa liste, celui de ce compte rendu ou un autre de la scène.</p>
      <p>Un compte rendu nomme un lieu, il ne donne pas de coordonnées. Tapez donc le nom et appuyez
        sur <strong>Localiser</strong> : latitude et longitude sont remplies par le géocodeur
        d'OpenStreetMap, tous les candidats restent listés, et en choisir un autre déplace le
        témoin. Ce qui est stocké est le nom <em>qualifié</em> qui a été résolu, pour qu'un lecteur
        ultérieur retombe au même endroit. Si vous modifiez une coordonnée à la main, un nom venu d'une
        recherche est recalculé d'après la nouvelle position, ou effacé : un nom décrivant un endroit où l'observation n'a plus
        lieu serait une fausse déclaration écrite. Un nom que vous avez tapé vous-même est gardé tel
        quel et jamais remplacé, même si aucune recherche ne le trouve.</p>
      <p><strong>Cap</strong> est la direction regardée, <strong>Inclinaison</strong> de combien
        vers le haut ou le bas, et <strong>Altitude</strong> s'entend au-dessus du niveau de la mer,
        sans pouvoir descendre sous la hauteur du sol à cet endroit : un témoin dans les Alpes n'est pas à
        0 m. Les sources de relief et d'imagerie se choisissent derrière l'engrenage de l'onglet
        <strong>Décor</strong>, qui dessine ce qu'elles donnent ; le ciel nocturne est dans l'onglet <strong>Ciel</strong>, et ce qu'on entend
        alentour dans <strong>Décor</strong>.</p>
      <p>Position, cap et inclinaison s'écrivent à la tête de lecture, comme une image clé de la
        trajectoire du témoin : réglez-les à un autre moment et le témoin se déplace ou se
        tourne entre les deux.</p>
      <p>La <strong>carte</strong> posée sur le rendu fait de même pour la position : cliquez sur le
        sol et le témoin s'y tient à la tête de lecture, exactement comme si les deux coordonnées
        avaient été saisies. La molette zoome autour du pointeur, un glisser déplace le terrain, et
        <strong>+</strong>, <strong>−</strong> et <strong>⤢</strong> (retour au trajet entier) sont là
        pour qui n'a ni l'un ni l'autre.</p>
    </div>

    <div class="group-doc">
      <h3>Chronologie</h3>
      <p>Un début, une fin, une durée, et un <strong>fuseau horaire</strong>, c'est-à-dire la règle de calcul de l'heure
        et non un simple décalage. Choisissez le fuseau du témoin et le décalage est dérivé des règles de ce
        fuseau <em>à la date de l'observation</em> : Valensole en juillet 1965 donne UTC+1, pas
        l'UTC+2 d'aujourd'hui, la France n'ayant rétabli l'heure d'été qu'en 1976.</p>
      <p>Le fuseau est rempli d'après les coordonnées, et ne remplace jamais celui que vous avez
        choisi. Les frontières de fuseaux sont grossières (Montgomery, en Alabama, tombe dans
        America/Chicago, qui avait l'heure d'été en 1948 quand l'Alabama ne l'avait pas) . Fuseau et décalage sont donc une seule information, réglable par l'un ou l'autre et toujours cohérente : choisissez un fuseau et le décalage suit ; saisissez un décalage et l'éditeur choisit un fuseau qui donnait ce décalage ce jour-là (celui du lieu quand il convient). Le seul autre choix est <em>inconnu</em>, qui n'a pas de décalage, et un nombre qu'aucun fuseau n'indique ce jour-là est refusé. Un décalage qu'aucune horloge à cette longitude
        n'aurait pu suivre est signalé, avec l'heure solaire du méridien en infobulle. Modifier l'une
        des deux dates retire une durée explicite dès que les deux dates donnent une durée exacte à
        elles seules.</p>
      <p>Chaque date est soit <strong>précise</strong> — un sélecteur, pour un instant complet exact — soit dite en <strong>EDTF</strong>, un texte, pour tout ce qu'un sélecteur ne sait pas dire : une année seule, un mois, une heure sans date, ou toute date en doute, qui se termine par <code>?</code> (incertain), <code>~</code> (approximatif) ou <code>%</code> (les deux). Le bouton à côté dit laquelle c'est et bascule de l'une à l'autre, en mettant le curseur dans le champ, comme un clic sur le libellé de la date. Survoler le texte montre, dans son infobulle, ce qui a été compris (« → juillet 1965 — incertaine »), et un <strong>(?)</strong> dans le champ liste la syntaxe. La plupart des archives ont besoin de l'EDTF : sur 241 dossiers de rr0.org, 43 % n'énoncent qu'une année et 17 % seulement une date avec une heure. La date d'un dossier est le même champ. La <strong>durée</strong> se saisit de la même façon : précise (un nombre de secondes), ou telle qu'elle a été énoncée (une durée ISO 8601 avec un doute ou une plage : <code>PT10M~</code>, <code>PT5M/PT10M</code>). Entre parenthèses après elle s'affiche la durée unique sur laquelle la simulation est jouée.
      <p><strong>Moments</strong> nomme l'instant de la tête de lecture (A, B, C… comme les croquis
        des enquêtes), avec une phrase de ce qui s'y passe. En choisir un dans la liste y va ;
        <strong>🎯</strong> retourne à celui affiché, ce que la liste ne peut pas faire une fois la
        lecture passée au-delà.</p>
    </div>

    <div class="group-doc">
      <h3>Décor</h3>
      <p>Ce qui se tenait autour du témoin, à une distance réelle vers l'est et vers le nord :
        bâtiments avec leurs étages et leurs fenêtres, arbres, lampadaires, véhicules, aéronefs —
        et <strong>d'autres témoins</strong>. C'est la seule chose qui puisse mettre un nombre sur
        une distance : si le phénomène est passé <em>derrière</em> ce hangar il était au moins aussi
        loin, <em>devant</em> cet arbre, au plus. Chaque croisement resserre d'un côté la largeur
        réelle du phénomène, pour tout l'enregistrement ; le résultat s'affiche sous la taille
        apparente, et dit « inconnue » quand rien ne croise sa ligne de visée — la réponse honnête
        pour la plupart des observations.</p>
      <p><strong>Le décor vient tout seul, là où un lieu a été relevé.</strong> Quand vous donnez un lieu à l'enregistrement (par son nom, par ses coordonnées, ou en déplaçant le témoin), l'éditeur demande au relevé qui le couvre ce qui se trouve dans un rayon de cent mètres, et met chaque arbre, bâtiment, pont et portée de ligne électrique dans la liste, à sa place, sa hauteur et sa largeur mesurées : en France, le LiDAR HD de l'IGN (un balayage aérien du pays entier) pour les arbres et les bâtiments, et sa carte pour les ponts et les lignes aériennes, avec leur tension. Aucun bouton à presser. Une ligne sous la liste dit combien ont été trouvés, et un choix à côté dit de quel relevé ils viennent : <em>IGN LiDAR HD + BD TOPO</em> (par défaut, celui qui en sait le plus), le laser seul, la carte seule, ou <em>Fichier</em>, qui garde le décor que dit l'enregistrement et ne demande plus aucun relevé, même quand le témoin se déplace (le choix est celui de l'enregistrement, et renvoie à son élément de l'onglet Fichiers), ou <em>Aucun</em>, qui laisse le décor à vous seul et retire ce qu'un relevé avait apporté (Annuler le remet, et ce que vous avez placé vous-même reste). Votre navigateur retient ce choix. Interroger un relevé envoie le lieu au service qui le fournit. Choisir un autre relevé l'interroge aussitôt sur le lieu où se tient l'enregistrement, et remplace ce que le premier avait apporté. Ailleurs, et partout où aucun relevé ne couvre le lieu, rien n'est demandé et rien n'est dit.
        Le décor ainsi obtenu est celui du jour du relevé, pas celui de l'observation : gardez-le, déplacez-le, redimensionnez-le ou supprimez-le, comme n'importe quel autre élément. Pour chaque type d'élément (arbres, bâtiments…), le relevé n'apporte rien si vous en avez déjà placé vous-même (ceux que vous avez placés restent), et il n'ajoute jamais rien à un enregistrement simplement chargé. Déplacer le témoin vers un autre lieu remplace ce qu'un relevé avait apporté pour le premier, et rien d'autre.</p>
      <p>Le relevé <strong>nomme</strong> aussi ce dont il connaît le nom. Un bâtiment prend le nom de la zone que la carte lui donne (<em>Mairie de Saint-Lô</em>, une poste, un beffroi), les parties de l'un étant numérotées ; un pont est nommé d'après la route qu'il porte (<em>Pont (Rue de Carentan)</em>), une portée de ligne d'après sa tension ; les autres sont numérotés comme tout ce que vous ajoutez. En France les <strong>routes</strong> de la scène viennent de la même carte, avec leurs noms, plutôt que d'OpenStreetMap, qui trop souvent ne répondait pas. Les bâtiments, comme les arbres, se tiennent sur le sol le plus bas sous eux, puisqu'ils sont construits dans la pente ; et une portée de ligne touche le sol à ses deux poteaux.</p>
      <p>Le <strong>rayon</strong> à côté du choix dit jusqu'où autour du témoin le relevé est interrogé, de 20 m à 3 km (100 m par défaut, et le navigateur le retient) : un rayon plus large ramène les bâtiments, ponts et lignes plus éloignés, tirés de la carte. Le laser, qui donne les arbres, n'est interrogé que dans 150 m. Hors de France, où le laser n'a pas volé, les bâtiments viennent d'OpenStreetMap (tout ce que ses bénévoles ont écrit d'un bâtiment est dessiné : hauteur, toit, couleurs ; le reste est un bâtiment ordinaire), sans arbres ; on la choisit dans la liste des relevés pour l'avoir n'importe où.</p>
      <p>Les <strong>lampadaires, feux, passages piétons et panneaux</strong> viennent avec tout relevé, d'OpenStreetMap ; à Paris les lampadaires viennent de l'inventaire de la ville elle-même (Paris Data), chaque lampe à sa place avec la couleur et le flux de sa lumière, l'orange d'une lampe au sodium comme le blanc d'une LED. OpenStreetMap est souvent lent ou en panne : la ligne sous le relevé dit alors que l'éclairage est attendu, et le plante quand il arrive, sans que vous ayez rien à faire (une étape de l'historique), ou dit qu'il n'est pas disponible pour l'instant, avec un bouton <strong>Réessayer</strong>.</p>
      <p>Pendant que le décor est recherché, un <strong>spinner</strong> couvre l'image ; choisir « Aucun » dans la liste des relevés arrête l'attente (ce que le relevé répond ensuite est jeté). Ce qui a été pris est <strong>daté</strong> : la ligne d'état donne le jour du vol du laser, de la photo aérienne et de la dernière édition de la carte, et chaque objet garde le jour le plus récent dont il est tiré (<code>surveyedOn</code>). Quand ce jour est <strong>postérieur à l'observation</strong>, un avertissement le dit, et continue de le dire si la date de l'observation est modifiée ensuite : le décor est alors un repère, pas ce qui se tenait là.</p>
      <p>Le <strong>toit</strong> d'un bâtiment est lu aussi : dans le laser, un toit à deux ou quatre pentes (et dans quel sens court son faîte) ou plat, le bâtiment montant alors jusqu'au faîte ; dans la photo aérienne, sa couleur (tuile, ardoise, zinc), prise sans le vert des arbres qui le recouvrent. Un toit que le relevé ne sait pas lire reste une simple boîte, pas une supposition.</p>
      <p>Les <strong>murs</strong> sont dessinés comme des murs : la couleur de la matière que la carte énonce pour eux (pierre, brique, béton, parpaing, bois ; un enduit clair, un peu différent d'une maison à l'autre, là où elle n'en énonce pas, soit deux bâtiments sur cinq), avec des fenêtres à chaque étage et une porte au rez-de-chaussée de la face avant. Ce sont les fenêtres typiques d'une façade, pas celles de cette maison, et certaines sont éclairées quand le Soleil est bien sous l'horizon : environ la moitié le soir, presque aucune de trois à cinq heures du matin, quelques-unes de plus à l'aube, selon l'heure de l'horloge (toujours les mêmes fenêtres, donc celles allumées à trois heures le sont encore à vingt et une). Les heures suivent l'enquête Emploi du temps de l'INSEE (2009-2010 : la moitié des couples dorment à 22 h 40 et la moitié sont levés à 7 h, neuf personnes sur dix dorment de 1 h à 6 h) ; la courbe entre ces points, les deux sur cent toujours debout et la moitié des fenêtres allumées quand tout le monde est debout sont des hypothèses. Tout ce qui concerne les murs et le toit (leur couleur, des murs nus, la forme du toit, sa hauteur et son faîte) peut ensuite être modifié dans les propriétés du bâtiment, comme n'importe quel autre décor.</p>
      <p><strong>Cliquez un objet sur l'image pour le sélectionner :</strong> le groupe Décor s'ouvre sur lui, encadré, prêt à être déplacé, dimensionné ou tourné. Glissez l'objet sélectionné pour le porter sur le sol ; avec <kbd>Maj</kbd> il ne va qu'est-ouest, avec <kbd>Alt</kbd> que nord-sud, avec <kbd>Ctrl</kbd> que haut-bas. Maintenez <kbd>Cmd</kbd> (ou deux de ces touches) pendant l'appui et c'est la vue qui tourne, comme au-dessus du sol nu — le moyen de la tourner depuis une forêt, où chaque appui tombe sur un arbre. Tourner la vue fixe la pose de la caméra à l'instant affiché. Maintenez <kbd>Alt</kbd> pendant qu'elle tourne (<kbd>Cmd</kbd>+<kbd>Alt</kbd> depuis un objet) et cette image clé ne fixe la vue que de cet instant : la rotation de la caméra pour y arriver et en repartir n'est pas filée dans l'image, alors qu'elle le serait avec une pose de caméra de cinéma. Une légende sur la scène le dit pendant que la vue tourne, et ce que le glisser change s'y affiche à mesure : l'orientation en degrés, avec les points cardinaux sur l'horizon, et l'horizon avec l'inclinaison. Survoler la scène n'affiche ni l'un ni l'autre.</p>
      <p><strong>Plusieurs témoins, et leurs points de vue.</strong> Un témoin placé ici peut porter
        l'URL de son <em>propre</em> enregistrement, et un clic droit sur lui dans la scène propose
        de le consulter — ce qui charge son récit et vous place là où il se tenait, regardant où il
        regardait. Deux personnes à cent mètres l'une de l'autre n'ont pas vu la même chose, et
        pouvoir passer de l'une à l'autre est ce qui fait cesser d'être une affirmation pour devenir
        quelque chose à vérifier. Le bouton <strong>🎯</strong> en fait la version réduite : il
        tourne le témoin courant vers ce qui est sélectionné.</p>
      <p>Publiés ensemble, ces enregistrements deviennent le sélecteur de témoin que voit un
        lecteur — voir <a href="/docs/format/#several-observers-the-case">le dossier</a> qui les liste.</p>
      <p>Au-delà de la place et de la taille, un objet a les <strong>propriétés de son type</strong>, présentées d'après ce que ce type permet de régler : étages, murs et toit pour un bâtiment, et son <strong>Intérieur</strong> : la fenêtre où se tient le témoin (sa façade, son étage et sa travée, et ce vers quoi il regarde), et l'état de chaque fenêtre, choisie d'un clic dessus dans la scène ou désignée par sa façade, son étage et sa travée (ouverte, volets, rideaux, lampe allumée ou éteinte quelle que soit l'heure, intensité et teinte de sa lumière) ; les fenêtres d'une voiture, dont le pare-brise et la lunette arrière ne s'ouvrent jamais ; la portée, le tablier et le garde-corps d'un pont ; les poteaux et le brin d'une ligne aérienne. Un champ vide ne dit rien et montre, en grisé, la valeur qu'utilise la scène. Un modèle porte ses propres couleurs : la <strong>Couleur</strong> unique n'est donc proposée que pour les formes de base ; un modèle peut offrir à la place la couleur d'une de ses parties — le costume d'une silhouette, les feuilles d'un arbre — ou un interrupteur d'une de ses parties — le train d'atterrissage rentré d'un avion de ligne — et tout autre réglage qui lui est propre, qui apparaissent ici de la même façon.</p>
      <p>Un décor peut aussi <strong>se déplacer</strong> (un avion qui traverse le ciel, une
        voiture qui passe) et porter des <strong>feux</strong> aux cadences réelles et
        réglementaires : anticollision de 40 à 100 éclats par minute, feux de détresse de 60 à 120.
        Sur une pose longue, cette cadence est dessinée : les lampes fixes laissent des traits, les
        clignotantes des points à intervalles réguliers — c'est exactement ce qui distingue la photo
        d'un avion de ligne de celle d'un phénomène qui ne clignote pas.</p>
      <p>Les <strong>jeux de lampes prêts à l'emploi</strong> proposés pour un objet sont ceux qui conviennent au modèle dont il est dessiné, mis à l'échelle de la machine : on n'offre pas à un avion de ligne ceux d'un hélicoptère, une voiture de police reçoit ses gyrophares. Le modèle dit aussi quel bruit fait un aéronef en vol (un A350 s'entend comme un gros porteur, la doublure de quelque chose dont personne n'a rapporté le bruit est silencieuse) et donne son moteur à un véhicule.</p>
      <p>Les <strong>feux d'un véhicule</strong> sont un réglage et non un interrupteur, car tout le monde ne les met pas, ni comme il faut : <strong>éteints</strong>, <strong>feux de position</strong> (qui montrent le véhicule et n'éclairent rien), <strong>feux de croisement</strong>, <strong>feux de route</strong> (loin, étroits, éblouissants) ou <strong>antibrouillards</strong> (bas et larges). On le choisit dans le groupe <em>État</em> de l'objet, à l'instant où l'on veut qu'il change : c'est écrit comme une image clé, comme l'interrupteur des lampes, et cela tient jusqu'à la suivante. Un faisceau éclaire vraiment la route, les bas-côtés, les arbres et les murs devant le véhicule. <strong>Auto</strong> met les feux de croisement tout seul à partir du crépuscule, ce que fait un conducteur. Placez le témoin dans un véhicule ou un aéronef et c'est celui où il se trouve : il l'entend de l'intérieur et son faisceau éclaire la route devant lui ; sans trajet propre, il va où il va.</p>
    </div>

    <div class="group-doc">
      <h3>Ciel</h3>
      <p>Le seul groupe qui ne soit pas un compte rendu. La météo est un fait mesurable en un lieu à
        un instant, et les groupes Lieu et Chronologie énoncent déjà l'un et l'autre : elle est donc relevée
        dans ERA5, la réanalyse de l'ECMWF, et affichée <em>en lecture seule</em> au-dessus d'une
        ligne nommant le jeu de données et l'instant UTC exact décrit. Un mauvais fuseau horaire s'y
        voit avant de se voir dans le ciel.</p>
      <p>Dans le groupe <strong>Ciel</strong>, la roue dentée en haut à droite ouvre <strong>Sources des données</strong>. Y choisir, pour <strong>Météo</strong>, <strong>Fichier</strong> plutôt qu'<strong>Open-Meteo</strong> lit la météo dans le fichier de l'enregistrement (en lui-même, ou dans un fichier à côté : voir l'onglet Fichiers) et ne la redemande plus à personne : les valeurs restent ce qu'elles étaient, avec le relevé dont elles viennent, et les champs deviennent modifiables ; modifiée, la météo devient celle du témoin et le relevé n'est plus nommé. Un enregistrement qui nomme une source est rejoué tel qu'il a été composé et n'est jamais reconsulté : un dossier publié se lit à l'identique hors ligne.</p>
      <p>Une consultation écrit un point météo au début, à chaque heure pleine et à la fin de
        l'enregistrement, chacun là où se tient le témoin à ce moment ; la piste est redisposée
        quand la durée de l'enregistrement change.</p>
      <p>Le groupe a ses propres parties, des onglets soulignés avec chacun son pictogramme (dans la colonne de gauche quand l'éditeur en a deux), une seule ouverte à la fois comme les groupes eux-mêmes. Les trois premiers sont
        <strong>Précipitations</strong> (leur type et leur intensité, et la case
        <strong>Orage</strong> : un code météo y signale un orage, à côté de la pluie et
        de la grêle, et elle allume les éclairs et le tonnerre avec son vrai retard),
        <strong>Nuages</strong>, et <strong>Vent</strong> (la direction vers laquelle il souffle et
        sa force ; c'est lui qui porte tout nuage qui n'a pas de vent propre).</p>
      <p>Les nuages sont la partie <strong>Nuages</strong> de ce groupe. Un ciel relevé
        arrive en trois couches, les bandes basse, moyenne et haute du relevé ; un ciel décrit par
        le témoin en compte autant qu'il en a vu. Chaque nombre du panneau est écrit dans
        l'enregistrement dès qu'il est valide, et la première modification met la lecture en pause :
        rien n'est enregistré sous une tête de lecture qui bouge.</p>
      <p>La <strong>portée des modifications</strong> décide de quoi parle une modification.
        <em>Instant courant</em> écrit un point météo à la tête de lecture, ou met à jour celui qui
        s'y trouve : c'est ainsi qu'un ciel change pendant l'observation — régler la nappe au
        début, avancer, la régler à nouveau. <em>Toute l'observation</em> applique la seule
        propriété que vous changez à chaque point existant, en laissant les autres telles quelles,
        ce qu'il faut pour « c'était du cumulus, pas du stratus ».</p>
      <p><strong>Couche</strong> les liste par rang, type et base. <strong>Ajouter une couche</strong>
        pose une nappe de cumulus à moitié couvrante à 1 500 m, à remodeler ; <strong>Supprimer la
        couche</strong> retire celle qui est sélectionnée. Une couche garde son identité d'un point
        à l'autre : en ajouter une à 40 secondes la fait apparaître en fondu depuis le point
        précédent plutôt que d'un coup.</p>
      <p>Puis les champs propres à la couche : <strong>Type de nuage</strong> (cumulus, stratus,
        stratocumulus, cirrus, inconnu — il forme les sommets, et un cirrus est la nappe qui fait
        les halos), <strong>Base</strong> et <strong>Épaisseur</strong> en mètres au-dessus du sol de
        référence, <strong>Couverture</strong> en pourcentage du ciel réellement couvert,
        <strong>Taille des nuages</strong> comme largeur d'un nuage en mètres — indépendante de la
        couverture, si bien qu'un même pourcentage peut être beaucoup de petits nuages ou quelques
        gros — <strong>Densité</strong> (0 transparent à 2) et <strong>Obscurité</strong> (0 blanc à
        1). <strong>Direction</strong> et <strong>vitesse du vent de la couche</strong> servent à une
        nappe qui ne va pas comme le vent au sol, ce qui est le cas de la haute d'ordinaire ; vides,
        elles signifient le vent général. La <strong>graine du motif</strong> choisit un autre
        arrangement des mêmes nombres, quand celui qui est dessiné met un nuage là où le récit dit
        qu'il n'y en avait pas.</p>
      <p><strong>Nuages individuels</strong> sert à celui que le récit place : celui derrière lequel
        le phénomène est passé, celui qui était là et nulle part ailleurs. <strong>Ajouter un nuage
        individuel</strong> en pose un dans la couche, devant votre regard, à la base de la couche.
        Il est dessiné comme un nuage de la couche — même texture, mêmes bords — et ne diffère de
        ses voisins qu'en se tenant exactement où vous le dites, même avec la couverture de la
        couche à 0 %. <strong>Pointer le nuage</strong> tourne le témoin vers lui.
        <strong>Supprimer ce nuage</strong> le retire.</p>
      <p>Cochez <strong>Sélectionner et déplacer les nuages dans le ciel</strong> et l'image
        elle-même devient la commande : cliquez un nuage pour le sélectionner, faites-le glisser pour
        le déplacer — dans le plan qui vous fait face, si bien qu'il garde sa distance pendant que
        son cap et son altitude suivent le pointeur, et il ne passe jamais sous le sol. Décochez, et
        les clics redeviennent ceux du lecteur. Les champs numériques font le reste, et le font
        exactement : <strong>position est</strong> et <strong>nord</strong> en mètres depuis le point
        de départ du témoin, sa propre <strong>base</strong>, son <strong>épaisseur</strong>, sa
        <strong>largeur</strong>, sa <strong>profondeur</strong> et sa <strong>rotation</strong>, sa
        <strong>densité</strong> et une <strong>obscurité</strong> qui, vide, est celle de la couche.
        Posez-le à deux instants et il dérive, grossit ou s'assombrit entre les deux ; par-dessus,
        il suit le vent de la couche comme tout autre nuage.</p>
      <p>Toute modification des nuages détache la météo du relevé : la source est abandonnée et
        aucune consultation ultérieure ne peut écraser ce que vous avez réglé. Rechoisissez
        <strong>Open-Meteo</strong> comme source et les trois couches du relevé reviennent, à la place des
        vôtres. La seule exception est l'<strong>alignement des cristaux</strong>, proposé sur une
        couche de cirrus seulement : aucun relevé météo ne le mesure, il reste donc modifiable même
        quand la météo vient d'ERA5. Des cristaux culbutant donnent un anneau nu ; des plaquettes à plat et des colonnes
        roulantes donnent parhélies, arcs et pilier.</p>
      <p>Dessous se trouve la ligne <strong>« Ciel : »</strong> — en lecture seule, et qui n'est même
        pas un relevé. Une pluie de météores est une position sur l'orbite terrestre et l'orbite
        d'une comète est un problème résolu : la date et le lieu suffisent à décider des deux. Elle
        énonce ce qu'il y avait d'autre dans ce coin de ciel : la pluie et son taux au-dessus du fond
        sporadique, la comète et sa magnitude, toute nova ou supernova dont la courbe de lumière
        relevée couvre cette nuit-là (le bouton 🌟 tourne le témoin vers elle), si l'orbite basse
        était encore éclairée, si la Voie
        lactée ou la lumière zodiacale pouvaient seulement être vues. À partir de février 2021, elle
        nomme aussi les satellites qui ont réellement traversé ce ciel assez brillants pour être vus,
        le plus brillant avec l'heure de son passage à la montre du témoin, et dit quand certains
        formaient un train de Starlink ; le bouton 🛰 amène la tête de lecture sur chaque passage tour
        à tour, du plus brillant au plus faible, et tourne le témoin vers lui. 🌠 et ☄ font de
        même pour le prochain météore et pour la comète. Quand l'instrument va plus loin que la
        magnitude 9, la ligne précise que les étoiles ne sont dessinées que jusqu'où va le catalogue
        de ce projet ; et un arc-en-ciel n'est mentionné que si de la pluie a été signalée.
        Que cela explique ou non quelque chose est la conclusion du lecteur, jamais l'affirmation du
        fichier.</p>
      <p><strong>Avions</strong>, un onglet de <strong>Ciel</strong>, dit quels avions un relevé contient autour du témoin. adsb.lol ne demande rien. Flightradar24 demande votre propre abonnement et sa clé, saisie là, qui reste dans la mémoire de la page jusqu'à ce que vous la rechargiez. Chaque demande dépense des crédits de cet abonnement, d'ordinaire 400 à 550 et au plus environ 900 : une est faite quand sa source est choisie, puis quand le lieu ou l'heure change. La ligne sous la clé dit combien de vols ont été tracés, dans quel rayon et pour quel coût, ou pourquoi la source n'a pas répondu. Seuls les huit plus proches au milieu de l'enregistrement ont une trace, et jusqu'où vous pouvez remonter dépend de votre formule (30 jours pour la moins chère). La liste donne le type, l'immatriculation, la distance, la direction, la hauteur dans le ciel et l'altitude de chaque vol à l'instant affiché, du passage le plus proche au plus lointain : dans un ciel clair, un avion fait un pixel ou deux, voire moins, et c'est donc elle qui dit qui était là. Choisissez-en un pour tourner la vue vers lui et l'entourer sur l'image ; s'il n'est pas encore là, l'enregistrement va au moment où il y est. Choisissez-le de nouveau pour retirer l'anneau, qui ne figure dans aucune image tirée de la scène. Tourner la vue ne change rien à l'enregistrement, et rien de cela n'y est écrit : ce sont des candidats compatibles, jamais une identification.</p>
    </div>

    <div class="group-doc">
      <h3>Phénomène</h3>
      <p>Le phénomène lui-même. Ovale ou polygone, couleur, transparence, halo, <strong>éclat</strong>
        (à quel point il éblouissait — une lumière qu'on ne peut pas regarder délave le champ autour
        d'elle, projette les aigrettes du diaphragme et sature au blanc, ce qu'aucun halo ne fait)
        et <strong>flou</strong> (à quel point ses contours paraissaient indistincts). Plusieurs
        formes peuvent partager une même chronologie — un engin, une flamme qui traîne, un second
        phénomène — chacune avec son nom, groupées, réordonnées ou supprimées depuis le menu contextuel
        du canevas.</p>
      <p><strong>Largeur apparente</strong>, <strong>largeur réelle</strong> et
        <strong>distance</strong> sont trois expressions d'une même relation, tenues en accord : modifiez
        l'une et l'une des deux autres suit — celle que <strong>Maintenir</strong> retient ne bouge
        jamais. Seul l'angle appartient à l'enregistrement ; la largeur réelle en découle, et la
        distance est celle à laquelle la scène dessine la forme, une hypothèse à essayer plutôt qu'un
        énoncé. À l'œil nu sur 60° répartis sur un canevas de
        360 pixels, un degré fait exactement 6 pixels et la pleine Lune environ 3 — un phénomène de
        3,5 m à 90 m fait donc 13 pixels de large, et non les 90 vers lesquels va la main. S'y
        tromper est la première cause de reconstitution fausse.</p>
      <p>Cette distance n'est jamais enregistrée avec l'observation, et <strong>Retirer l'hypothèse
        de distance</strong> la reprend. Une forme dessinée dans une forme
        visible plus grande se tient à la distance de celle-ci, juste devant, pour qu'un feu sur un
        engin reste sur l'engin.</p>
      <p>La <strong>fréquence d'échantillonnage</strong> est la cadence à laquelle le curseur est lu
        pendant l'enregistrement.</p>
      <p>Le sélecteur en haut de ce groupe, <strong>Compte rendu</strong>, dit comment le compte rendu est dessiné et édité : <em>2D · formes</em>, les angles que le témoin a dessinés, ou <em>3D · corps</em>, ce qu'il a dit qu'ils étaient. En choisir un ouvre la partie correspondante de ce groupe, et ouvrir une partie règle le sélecteur ; une lecture d'un compte rendu n'a pas de formes, donc pas de sélecteur. Voilà pour les <strong>Formes</strong> du groupe : ce que le témoin a dessiné. Ses
        <strong>Corps</strong> sont ce que le témoin a dit que ces formes étaient, en 3D : chaque
        corps désigne les formes qu'il représente et le modèle qui le dessine, une forme de base, un
        modèle du catalogue, ou un fichier glTF à une adresse. Cette adresse peut être relative au
        fichier de l'enregistrement : un <code>sighting.json</code> et le <code>craft.gltf</code> posé
        à côté fonctionnent ensemble depuis n'importe quelle page ; son crédit (nom et licence) est
        exigé avant qu'il soit dessiné. <strong>Titre de la lecture</strong>, en haut de cette partie, nomme ce que l'enregistrement affirme — « Engin sur ses jambes », « Avril 2013 : une maquette au bout d'un fil » — et est toujours proposé : en saisir un crée la lecture avant qu'un corps le fasse. <strong>+</strong> ajoute un corps (et la lecture, si
        l'enregistrement n'en a pas) : il représente la forme sélectionnée, dans sa direction, à la
        distance où la scène la dessine et à la taille que sa largeur apparente donne là, en une
        seule image clé à la tête de lecture ; ou posé au sol si la ligne de visée le touche avant cette
        distance ; sans forme sélectionnée, il est placé là où le témoin regarde. 🎯 tourne le témoin vers le corps. Un
        enregistrement peut ne tenir que des corps : sa dernière forme se supprime.
        <strong>À</strong> la tête de lecture, la position du corps (depuis le témoin, ou dans le
        monde), sa taille et son attitude sont affichées telles qu'elles sont à cet instant ; en
        modifier une écrit une image clé là, et c'est ainsi qu'un corps reçoit son mouvement :
        déplacer la tête de lecture, modifier de nouveau. Une telle image clé ne dit rien d'autre :
        la lumière, la flamme et les parties mobiles du corps continuent comme avant. Quand cette partie est ouverte, on peut aussi saisir un corps sur l'image : le glisser le
        déplace d'autant que le pointeur tourne (sur le relief s'il est au sol, à la même distance
        s'il vole), et la molette au-dessus de lui le rapproche ou l'éloigne. Le corps affiché
        est encadré de poignées : un coin le dimensionne en entier, un côté l'étire à l'horizontale,
        le haut ou le bas le grandit, et la tige au-dessus le tourne quand le pointeur va à gauche ou
        à droite ; avec Maj, elle le cabre quand le pointeur monte ou descend et le fait rouler
        quand il va de côté. Tout cela écrit la même image clé que les champs, qui montrent où il est allé. Le mouvement d'un corps est donné par le fichier, et
        affiché ici. L'image dessine les corps, avec les formes à côté en contours pour les
        confronter, quel que soit le groupe ouvert, sauf dans la partie Formes, où les formes sont
        dessinées seules et en entier.</p>
      <p>Ce qui s'est passé dans le ciel pendant l'enregistrement, en tant que faits (un tir laser, un lancement de fusée), n'est pas dans le groupe Phénomène mais dans <strong>Ciel</strong>, à côté de l'état du ciel (précipitations, nuages, vent) : ce n'est ni la lecture du compte rendu, ni le décor, qui dure plus longtemps que l'observation. Sa partie <strong>Faisceaux</strong> liste les faisceaux de lumière (un laser, un projecteur) : les points de leur trajet (où il quitte l'émetteur, d'éventuels miroirs, où il finit), leur longueur d'onde, leur puissance, leur divergence et quand ils sont allumés ; leur éclat est ce que l'air en diffuse, calculé. Sa partie <strong>Projecteurs de ciel</strong> liste les projecteurs au sol (skytracker, skyrose, faisceaux de ciel d'un événement) : où chacun se trouve et à quelle hauteur, combien de faisceaux il envoie, l'intensité et la largeur de chacun et la couleur de sa lumière, et comment ils bougent (immobiles, en balayage aller-retour, en gerbe tournante, en trèfle de skytracker), de combien ils s'inclinent et à quelle cadence ; outre ses faisceaux blancs dans l'air, chacun éclaire la base des nuages là où il les rencontre, une tache qui bouge avec lui, ce qu'on en voit de loin. Sa partie <strong>Lancements</strong> liste les lancements de fusée, leur chemin, leur moteur et leur panache. Sa partie <strong>Lanternes</strong>, à côté, est une lecture du compte rendu plutôt qu'un fait : des lanternes célestes lâchées du sol, ce qu'étaient ses lumières. Chaque lâcher indique d'où elles partent (en mètres à l'est et au nord du lieu de l'enregistrement), combien, entre quelles secondes, combien de temps elles brûlent et à quelle chaleur, les formes qu'elles représentent, le vent au sol et en altitude, la température de l'air et ses rafales, et la lanterne elle-même : sa lumière, sa forme (ronde à la base et carrée au sommet, ou en montgolfière au sommet en lobes) et la couleur de son papier, qui teinte sa lumière ; leurs vols sont calculés, chaque lanterne montant, dérivant et s'éteignant à sa façon. Sa partie <strong>Oiseaux</strong> est aussi une lecture : des nuées d'oiseaux prises pour ce qui a été vu. Chaque nuée indique son espèce, combien, sa disposition (un oiseau seul, en V, en J, en échelon, en file, de front, une foule lâche, ou une nuée qui vole d'elle-même), son battement d'ailes et sa façon de voler, ses couleurs et la lumière d'une ville sous elle, et les points de son trajet, sur une frise à elle comme celle des rentrées ; le vol de chaque oiseau en est calculé, ses ailes battant au rythme de son espèce. Sa partie <strong>Drones</strong> est elle aussi une lecture : des drones pris pour ce qui a été vu. Chacun indique sa cellule (un quadricoptère, un « drufo » en forme de soucoupe cerclé de LED, ou un drone à voilure fixe), combien et comment disposés (un seul, un groupe lâche, de front), vers où pointe son nez, le vent contre lequel il s'incline, s'il s'entend, sa couleur et chaque feu de sa cellule (éteint, sa couleur, son intensité en candelas, combien de fois il éclate par seconde et combien de temps), et les points de son trajet sur une frise à elle : deux points au même endroit font un vol stationnaire. Son vol en est calculé : un multirotor s'arrête où son trajet s'arrête, démarre et ralentit en douceur, et s'incline vers où il va et contre le vent. Sa partie <strong>Ballons</strong> est elle aussi une lecture : des ballons pris pour ce qui a été vu. Chacun indique son type (une montgolfière, un ballon de baudruche, à LED ou métallisé, rond, en étoile, en cœur ou en personnage, un ballon pilote ou un ballon-sonde, un ballon stratosphérique, pressurisé ou infrarouge, un ballon solaire ou captif, un ballon farceur au-dessus de bougies, combien allumées, ou d'un feu de détresse, un ballon anti-grêle et la hauteur où sa torche s'allume) et ce qui diffère de son type (le gaz dont il est gonflé, son poids), d'où et quand il est lâché, un seul ballon ou un groupe (combien, sur quelle durée, dans quel rayon, avec quel écart de gonflage), le vent au sol et un vent d'altitude, la température et les rafales de l'air, la hauteur tenue par le pilote d'une montgolfière, le câble d'un ballon captif, la lampe d'un ballon pilote, et la durée sur laquelle son vol est calculé. Son vol en est calculé : il monte de ce que son gaz ou son air chaud porte au-delà de son poids, enfle à mesure que l'air se raréfie jusqu'à éclater ou flotter, et suit le vent de chaque hauteur. Sa partie <strong>Dirigeables</strong> en est une aussi : un dirigeable souple, un Zeppelin NT, un dirigeable lumineux, un aérostat captif ou un grand dirigeable rigide, son vent, ses couleurs, son enseigne allumée ou non et sa couleur, l'enveloppe éclairée d'un dirigeable lumineux, chaque feu de son type, et les points de son trajet sur une frise à elle, comme pour un drone ; un aérostat captif reste à son premier point, le nez au vent. Sa partie <strong>Cerfs-volants</strong> en est une aussi : des cerfs-volants pris pour ce qui a été vu. Chacun indique son type (un losange avec sa queue, un delta, un cellulaire, ou un Circoflex, anneau de Mylar de quelques mètres, presque immobile et qui scintille) et ce qui diffère de son type (la surface de sa voile, son poids), ses couleurs, où se tient son pilote, combien de ligne il a et ce qu'elle pèse, quand elle est déroulée et enroulée et à quelle vitesse, le vent à 10 m et un vent plus haut, la température de l'air et ses rafales dans le sens du vent et en travers, ses LED allumées ou non, leur éclat et leur couleur, et les lanternes de papier accrochées à sa ligne, combien, à quel écart, leur éclat et leur poids. Où il vole en est calculé : là où sa portance, sa traînée, son poids et la traction de sa ligne s'équilibrent dans le vent de sa hauteur ; il louvoie dans les rafales, monte à mesure qu'on déroule sa ligne, vole plus bas avec des lanternes, et reste au sol par vent trop faible. Sa partie <strong>Rentrées</strong> liste les rentrées atmosphériques, chacune d'un type choisi dans une liste qui en dit la nature : un météore ou un bolide, venu seul, ou un satellite, un étage de fusée ou une capsule, mis en orbite, dont seul l'objet se nomme d'après le catalogue des satellites ; une nouvelle part de ce qu'est d'ordinaire son type (distance, vitesse, durée, altitudes, pièces), à remplacer par le trajet que ses sources établissent, ou par là où le témoin l'a vue (où elle est apparue et s'est éteinte, azimut et hauteur, et combien de temps), dont son trajet est déduit. Un module peut ajouter des types. Sa partie <strong>Aurores</strong> liste les aurores de la nuit : le degré d'agitation du champ magnétique (l'indice planétaire Kp, ou au-delà de 9 l'indice Hp du GFZ, sans plafond), dont se déduisent le bord de l'ovale, ses arcs et leur éclat, et le rouge d'un orage, chacun pouvant être donné autrement (le bord d'après un satellite, un arc mesuré), et quand elle est là. Sa lumière est calculée le long de chaque ligne de visée à travers la haute atmosphère, verte en bas et rouge en haut, ses arcs couchés le long du champ, de sorte qu'elle apparaît en lueur sur l'horizon côté pôle de loin, en arcs et en draperies de plus près, et en couronne de dessous ; l'œil adapté à la nuit la voit plus grise qu'un appareil photo. La case <strong>Ciel des sources</strong>, cochée par défaut, met dans le ciel ce que les sources savent de cette date et de ce lieu (les météores des essaims et les sporadiques, les bolides enregistrés par un réseau de caméras, les rentrées connues, les satellites suivis, l'aurore qu'implique l'activité géomagnétique archivée par le GFZ, quand aucune n'est donnée) ; décochée, le ciel ne contient que ce que dit l'enregistrement. Sous chaque rentrée, <strong>Dans les sources</strong> dit ce qu'en font les enregistrements, dans les marges d'erreur d'un témoin (±6 min, cap ±45°, hauteur surestimée, durée ×/÷3) : connue (un bolide du Global Meteor Network, l'objet qu'elle nomme au catalogue des satellites, une rentrée vue tomber près d'ici), possible (une rentrée connue ce jour-là, quelque part sur son orbite), attendue et absente (un bolide brillant de nuit sous un ciel que le réseau surveille, un objet mis en orbite depuis 1957 dont le catalogue n'a rien), impossible (en orbite avant le 4 octobre 1957), ou une absence qui ne dit rien (un météore faible, un ciel que personne ne surveille, une date d'avant les enregistrements), et pourquoi. Un météore est dit compatible avec un essaim actif cette nuit-là quand son trajet, prolongé vers l'arrière, passe à moins de 20° du radiant de l'essaim, jamais sûrement un de ses météores ; sinon sporadique, comme la plupart. Un champ vide montre, en grisé, la valeur utilisée. Ils sont dessinés quel que soit le groupe ouvert.</p>
    </div>

    <div class="group-doc">
      <h3>Son</h3>
      <p>La moitié de ce qui rend ces récits étranges tient au son — le plus souvent à son absence.
        Un <strong>timbre</strong> (bourdonnement, sifflement, grondement, crépitement, ou aucun),
        une <strong>intensité</strong> et une <strong>hauteur</strong>, posés en images clés sur la même
        horloge que la forme : un engin posé silencieux au sol et entendu seulement au décollage,
        cela fait deux images clés.</p>
      <p>Le son est <em>synthétisé</em> à partir de cette description, exactement comme la forme est
        dessinée à partir de la sienne, sans un octet d'audio embarqué. Un enregistrement qui a
        réellement capté le son peut pointer vers le fichier audio. Notez la différence entre les
        deux silences : <em>aucun</em> signifie que le témoin a déclaré n'avoir rien entendu ;
        l'absence totale de piste sonore signifie que personne ne le lui a demandé.</p>
      <p>Intensité et hauteur glissent d'une image clé à l'autre ; le timbre et le fichier audio
        changent à l'image clé. Un fichier audio sur un autre site doit être servi à toute origine
        (CORS), et un navigateur ne joue rien tant que le lecteur n'a pas cliqué une fois dans la
        page.</p>
    </div>

    <div class="group-doc">
      <h3>Photos</h3>
      <p>Des photos des lieux, posées sur la scène pour comparer les deux. <strong>Ajouter depuis une
        adresse</strong> prend une photo servie à tout site (celles des dossiers de rr0.org le sont) ;
        <strong>Ajouter un fichier</strong> en embarque une de votre disque dans l'enregistrement, en
        vous disant son poids. Donnez-lui un <strong>nom</strong>, un <strong>crédit</strong> et son
        lien, dites si elle a été <strong>prise à</strong> un instant de l'observation et si quelqu'un a
        fait un <strong>dessin par-dessus</strong>, et réglez son <strong>opacité</strong> de départ — le
        lecteur la fera glisser ensuite.</p>
      <p>Une <strong>vidéo</strong> se pose de la même façon et suit la barre de lecture : dites où elle <strong>débute</strong>, quelle partie de son fichier et à quelle vitesse (le ralenti d'une diffusion). La recaler au point de lecture écrit une image clé, car sa caméra bouge ; <strong>Retirer le recalage de cet instant</strong> la reprend. Son adresse doit autoriser les autres sites à la lire : pas une page YouTube.</p>
      <p>Sous une vidéo, <strong>Objets de la vidéo</strong> suit ce qui s'y déplace, comme le fait le mcDonald UAP Toolkit (Haqq-Misra 2026), mais dans cette page : rien n'est envoyé. Déplier la section ouvre l'analyse sur le fichier et l'extrait de la vidéo ; <strong>Analyser</strong> le lit, l'avancement dit par-dessus la vidéo, qui suit les images lues. Chaque image est lue telle qu'elle a été encodée ; dans chacune, les petites taches qui se détachent de ce qui les entoure, plus claires ou plus sombres selon ce qu'on choisit, et qui n'étaient pas là un dixième de seconde plus tôt sont trouvées, puis suivies d'image en image en une piste par objet, gardée quand il est <strong>vu au moins</strong> aussi longtemps que dit (5 s par défaut, jamais plus que l'extrait lu). Pour une caméra qui tient une scène (une tourelle sur une île, un trépied), <strong>Soustraire le fond tenu</strong> retire d'abord cette scène, gardée alignée quand elle glisse, pour que les points faibles qui la traversent ressortent. Pour chaque objet, elle donne sa vitesse à travers l'image, le battement de sa lumière et de sa taille avec leur spectre (le battement d'ailes d'un oiseau y est un pic étroit), et ce qu'on sait de la caméra et de la scène change les pixels en mètres : le champ en largeur, une chose de longueur connue, des distances supposées, ou la vitesse et la hauteur d'une caméra embarquée sur un avion. Chaque objet tient une ligne des mesures, triées par n'importe quelle colonne : combien de temps et sur combien d'images il a été vu, sa vitesse, sa lumière, sa taille à l'écran et, dès que le monde est connu, sa taille, sa distance et sa vitesse dans le monde ; sa couleur désigne sa courbe dans le spectre, en tirets, en points puis en tirets-points au-delà de la huitième. L'analyse est remise comme une page qui se suffit à elle-même (<strong>Rapport (HTML)</strong>), comme ses données (<strong>Données (JSON)</strong>) ou imprimée (<strong>Imprimer / PDF</strong>). <strong>Ajouter au témoignage</strong> fait de chaque objet une forme du témoignage, là où pointent ses pixels d'après l'alignement de la vidéo à chaque instant (tous les dixièmes de seconde), sa taille l'angle que couvrent ses pixels, sa première direction et sa première taille marquées <em>mesurées</em>, la vidéo nommée (annulable). Une lecture y est alors tenue à l'instrument : une direction à son erreur, une taille à ce qu'il résout au champ cadré, et une taille qui ne dépasse pas cela n'est qu'une borne. Alignez d'abord la vidéo sur la scène et posez-la à l'instant qu'elle montre.</p>
      <p>Sous chaque photo ou vidéo, <strong>Métadonnées du fichier</strong> montre tout ce que son fichier dit de lui-même : l'appareil et ses réglages, le logiciel, les dates, la position, les pistes d'une vidéo et la régularité de sa cadence. Un avertissement vient en premier quand le fichier dit que l'image a été générée ou faite de morceaux générés (un type de source numérique IPTC, un générateur d'images ou de vidéos nommé dans un champ, les réglages d'un générateur laissés dans un PNG) ; il dit aussi quand des Content Credentials (C2PA) sont là, sans vérifier leur signature, et quand aucun champ ne nomme d'appareil. Rien de cela ne prouve qu'une image est authentique ou truquée : ces champs peuvent être écrits par n'importe qui, et la plupart des images passées par un réseau social les ont perdus.</p>
      <p>Tant que ce groupe est ouvert, le canevas appartient à la photo sélectionnée, son cadre en
        pointillés bleus : <strong>glissez</strong> dessus pour la tourner (glisser à côté tourne toujours
        le témoin), <strong>molette</strong> pour son
        champ, ou saisissez <strong>cap</strong>, <strong>assiette</strong>, <strong>roulis</strong> et
        <strong>champ vertical</strong>, ou <strong>prenez la pose du témoin</strong> comme point de
        départ. Pour mesurer plutôt qu'estimer, <strong>Ajouter un repère</strong> arme deux clics : un
        détail sur la photo, puis le même détail dans le rendu. Deux repères tournent la photo pour les
        faire coïncider, trois ou plus ajustent aussi son champ ; chacun a un nom et un écart, vert
        jusqu'à un degré, orange jusqu'à trois, rouge au-delà, et chaque extrémité se déplace. Sur une vidéo, un repère appartient à l'image où il a été nommé : seuls ceux de cet instant sont listés et ajustés, et recalent la vidéo à cet instant.
        <strong>Adopter comme pose du témoin</strong> écrit alors cap, assiette et roulis ajustés dans
        la pose au point de lecture, comme une mesure, avec sa provenance. <strong>Photos de rue à
        proximité</strong> demande à Panoramax les photos prises à moins de 300 m du témoin, chacune
        arrivant déjà recalée en cap.</p>
      <p>Sous une photo, <strong>Chercher les reflets</strong> cherche dans la photo choisie les reflets fantômes de
        l'objectif : les copies pâles d'une lumière vive que renvoie le verre de l'objectif, chacune de
        l'autre côté de l'axe de l'objectif par rapport à sa lumière, à la même distance, quelle que soit
        sa forme : un point, le grand disque pâle d'un lampadaire, une façade éclairée retournée. Chaque
        reflet trouvé est cerclé sur la photo, là où elle se tient sur la scène (on voit ainsi que la lumière
        d'un reflet est un lampadaire du décor), et relié à sa lumière par un pointillé qui passe par l'axe ; la phrase
        dessous dit combien, et avec quelle certitude : un seul petit peut être un hasard, plusieurs sur
        un même axe, ou un dont toute la forme correspond à celle de sa lumière, guère. Le reflet d'une
        lumière hors de l'image (la Lune juste hors cadre) ne peut pas être reconnu d'après elle. Quand cet axe n'est pas le centre de l'image, la photo a été recadrée. <strong>Masquer les reflets</strong> les retire de la scène, pour voir la photo dessous, et <strong>Afficher les reflets</strong> les remet. La photo
        doit être lisible : un fichier à vous l'est toujours, une adresse seulement si son site le
        permet. La recherche, et ce dont elle a besoin, ne sont chargées que si vous la demandez, comme
        tout ce qui traite les photos : un enregistrement qui n'en a aucune n'en charge rien.</p>
      <p><strong>La carte du témoin</strong>, en encart dans la scène, est dessinée sur la photographie du sol d'aujourd'hui. Survolez-la : un menu, à côté de ses boutons de zoom, la pose sur une autre carte quand il y en a une du lieu, les photographies aériennes de l'IGN depuis 1950 en France, les cartes topographiques de l'USGS aux États-Unis. Celle que vous choisissez est conservée dans l'enregistrement, et sa période reste écrite sur la carte : Socorro (1964) s'ouvre ainsi sur la feuille de 1959, où est dessinée la piste qu'a prise la voiture de patrouille.</p>
      <p><strong>Cartes</strong> en ajoute d'autres à ce menu, prises à tout service qui sert des tuiles : donnez un <strong>nom</strong>, une <strong>période</strong>, l'<strong>adresse des tuiles</strong>, avec <code>{z}</code>, <code>{x}</code> et <code>{y}</code> à la place du zoom, de la colonne et de la ligne (ou <code>{bbox-epsg-3857}</code> pour un service WMS), et un <strong>crédit</strong>. Cochez <strong>Affichée à l'ouverture de la carte</strong> pour que la carte s'ouvre dessus. Le service doit laisser les autres sites lire ses tuiles, et une clé écrite dans l'adresse peut être lue par quiconque reçoit l'enregistrement. Une image donnée à la place, depuis votre disque ou à une adresse, passe dans les images sur la carte, pour y être placée.</p>
      <p><strong>Images sur la carte</strong> pose une image à vous sur la carte affichée, quelle qu'elle soit : un plan publié dans une revue, un croquis, une carte scannée. Donnez un fichier, gardé dans l'enregistrement, ou une adresse ; puis <strong>Placer sur la carte</strong> et faites glisser l'image pour la déplacer, son coin jaune pour la dimensionner et la tourner. Son centre, sa largeur au sol, la direction de son haut et son opacité peuvent aussi être saisis. Son crédit est listé avec les autres. Avant de partager l'enregistrement, assurez-vous d'avoir le droit de publier l'image.</p>
      <p><strong>Tracés d'enquêteur (KML, KMZ, GeoJSON)</strong> lit un fichier Google Earth, ou le GeoJSON qu'écrit tout SIG (QGIS, PANs Detector), et ajoute ce qu'il
        dessine : lignes de visée, axes, contours et repères, avec leurs noms, couleurs et hauteurs. Ils
        sont affichés sur la scène et sur la carte dans leur couleur propre, en pointillés sur la carte,
        comme ceux de l'enquêteur et non de la reconstitution : rien n'est ajusté sur eux, et chacun est
        crédité au fichier d'où il vient tant que vous n'avez pas mieux à dire. Renommez-en un, indiquez sa
        <strong>source</strong>, ou supprimez-le ; le lecteur offre un bouton pour les masquer tous. Les noms s'affichent à côté de ce qu'ils nomment, sur la scène comme sur la carte ; la carte s'élargit pour cadrer ce qui est proche du témoin (une ligne qui file vers l'horizon est laissée filer), et chaque source figure dans les crédits. Les traces GPS (<code>gx:Track</code>) sont lues comme des lignes. Un GeoJSON qui annonce un autre système de coordonnées que le WGS 84 est refusé plutôt que lu comme des degrés : reprojetez-le en EPSG:4326 d'abord.</p>
      <p>Une photo ne vaut que depuis un point : la recaler enregistre donc aussi <em>d'où</em> elle a
        été recalée, la position du témoin à la tête de lecture. En lecture, elle s'efface en
        fondu quand le témoin s'éloigne de ce point (entière à moins de 2 m, disparue au-delà de
        20 m) et revient quand il y retourne, plutôt que de montrer une comparaison qui ne tient plus.</p>
    </div>

    <div class="group-doc">
      <h3>Fichiers</h3>
      <p>Les fichiers dont l'enregistrement est fait, choisis un à un au-dessus de l'onglet : l'enregistrement lui-même, et chaque annexe qu'il porte en instantané à côté de lui (relief, photo du sol, routes, eau, voies ferrées, cultures, haute atmosphère, photo de la carte ; voir <code>snapshots</code> dans le format). Le sélecteur ne désigne chaque fichier que par son contenu ; son emplacement est indiqué dans son champ de fichier : une adresse, que vous pouvez remplacer par un fichier à vous ou par une autre adresse. Donner à une annexe l'adresse de l'enregistrement lui-même la range dans l'enregistrement, dont le texte s'affiche alors dessous, la section de l'annexe surlignée ; une adresse où aucun fichier n'existe encore est celle où Sauver l'écrira. Une annexe dit quand et auprès de qui elle a été relevée, avec <strong>Rafraîchir</strong> pour la relever à nouveau, <strong>Sauver</strong> pour avoir son fichier, et son texte à modifier quand c'est du JSON. La météo, le lieu, le ciel nocturne et le décor en sont aussi, dans l'enregistrement ou dans un fichier à eux. Quoi qu'on choisisse, <strong>Sauver</strong> en donne les données. Chaque source que l'éditeur ou la scène interrogerait (géocodeur du lieu, atlas du ciel nocturne, relief, imagerie, routes, eau, voies ferrées, cultures, haute atmosphère, météo) se choisit dans son groupe (Lieu, Décor, Ciel), un type de données à la fois (<strong>Données</strong>, puis sa source), entre le service interrogé en direct et <strong>Fichier</strong>. <strong>Fichier</strong> lit ces données dans les fichiers de l'enregistrement et renvoie à leur élément ici ; un fichier pas encore relevé l'est aussitôt. Rien n'est gardé sans que vous le demandiez : une fois le décor d'un lieu arrivé, l'éditeur demande quels groupes de données garder dans l'observation, chacun coché ; <strong>Garder la sélection</strong> les relève aussitôt, et les autres sont redemandés à chaque lecture, pour un fichier plus léger qui profite des mises à jour des sources. Les objets du décor que le relevé a donnés (bâtiments, arbres, mobilier urbain) en font partie : laissés en direct, seuls ceux que vous avez modifiés sont sauvés, et les autres sont redemandés au relevé à chaque lecture ; s'il n'en donne plus un que l'observation nomme, la scène le signale.</p>
      <p>L'enregistrement lui-même. <strong>Charger un fichier d'observation</strong> fait entrer un enregistrement existant, <em>depuis votre disque</em> ou, d'un clic sur ces mots, <em>depuis une adresse</em>, et <strong>Sauver</strong>
        vous remet le fichier. <strong>Exporter en KML</strong> vous remet à la place un fichier Google Earth, contenant ce que la reconstitution a de cartographiable : où se tenait le témoin, son trajet s'il s'est déplacé, la direction énoncée pour chaque phénomène à chaque image clé, où une lecture place ce qui aurait été vu, et les tracés importés, rendus tels qu'ils sont venus. Ouvrez-le dans Google Earth ou dans QGIS et superposez-le à votre propre géométrie. Une ligne de visée est une direction et rien d'autre : elle est donc tracée sur cinq kilomètres conventionnels, que sa propre description annonce comme tels — lisez son azimut, pas son extrémité. Les hauteurs sont comptées depuis le sol d'où le témoin est parti, ce que le fichier précise. <strong>Exporter en GeoJSON</strong> écrit la même chose dans le format que lit tout SIG : du WGS 84 sans membre <code>crs</code>, comme l'exige la RFC 7946, chaque figure disant à quel groupe elle appartient et depuis quoi ses hauteurs sont comptées, le GeoJSON n'ayant de mot ni pour l'un ni pour l'autre. Un point après cet onglet dit que l\'enregistrement contient des modifications non sauvées ; charger un autre fichier ou une autre adresse alors qu\'il en contient demande d\'abord confirmation. Dessous, le même enregistrement en texte JSON, tenu à jour dans les
        deux sens : ce que vous changez dans le formulaire ou sur le rendu y apparaît, et un texte
        qui s'analyse devient l'enregistrement dès que vous cessez de taper (la tête de lecture
        reste où elle était). Un texte qui ne s'analyse pas est signalé sur sa ligne et ne change
        rien tant qu'il ne s'analyse pas.</p>
      <p>L'éditeur connaît le format : <kbd>Ctrl</kbd>+<kbd>Espace</kbd> liste les clés qu'un objet
        peut prendre, avec ce que le modèle en dit, et les mots qu'une clé accepte. Il n'est chargé
        qu'à la première ouverture de ce groupe, donc il ne coûte rien à qui ne quitte pas le
        formulaire.</p>
      <p><strong>Modules</strong>, le dernier élément du sélecteur, ajoute ce que d'autres publient : imagerie, relief, modèles 3D, source météo, événement du ciel. Collez l'adresse d'un module et appuyez sur <strong>Ajouter</strong> : vos modules restent dans ce navigateur, peuvent être désactivés ou retirés, et enregistrés dans un fichier pour les charger ailleurs. <strong>Nommé par cet enregistrement</strong> dit que l'enregistrement en a besoin. <strong>Vérifier</strong> confronte un module à ce qu'UFO@home attend de lui et dit ce qui ne va pas et ce qui n'a pas pu être essayé, en interrogeant ses services avec le lieu et la date de l'enregistrement ; cela ne dit rien de l'exactitude de ses données ni de sa sûreté. Voir <a href="/docs/modules/">comment ajouter les vôtres</a>.</p>
    </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Survoler la scène nomme ce qu'on y voit</h2>
    <p>Survoler la scène nomme ce qui est sous le curseur. Une étoile donne son nom, et <kbd>Alt</kbd> enfoncé sa
      magnitude et sa hauteur — « Vénus, mag −4, 8° au-dessus de l'horizon » répond à lui seul à un signalement
      de lumière vive près de l'horizon, là où un nom seul ne répondrait pas. Le Soleil, la Lune, les
      planètes et toute comète levée cette nuit-là répondent de même, et tout le décor
      aussi : un bâtiment, un arbre, un autre témoin. Avec <kbd>Alt</kbd> enfoncée, un élément du
      décor dit aussi sa taille et sa distance à l'œil (« Arbre 19 — 2 × 2 × 11,8 m, à 540 m ») :
      la mesure n'est prise qu'alors.</p>
    <p>Ce que le sol cache ne répond pas. Une étoile derrière une colline est aussi invisible qu'une
      étoile sous l'horizon : ni l'une ni l'autre n'est proposée — une reconstitution n'est pas la
      liste de ce qu'il y a dans le ciel, c'est ce qui pouvait être vu d'où se tenait le témoin.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Quelques règles à connaître</h2>
    <div class="prose-wide">
      <ul class="plain">
        <li><strong>Une image clé se maintient, sans fondu.</strong> Une forme absente d'une image clé
          ultérieure reste dans son état ; une forme dont la première image clé est à cinq secondes est
          déjà peinte, dans cet état, dès zéro. Pour qu'une chose cesse d'être visible, posez-lui une
          image clé à transparence 1.</li>
        <li><strong>L'énoncé l'emporte sur le déduit.</strong> « Il est entré dans un nuage » est
          énoncé par le témoin, jamais calculé par la géométrie : ce format décrit une apparence
          dans un champ de vision, pas une position dans l'espace, donc rien en lui <em>ne peut</em>
          savoir si un nuage s'est interposé.</li>
        <li><strong>En pause, tout est en pause.</strong> Pluie qui tombe, scintillement des étoiles,
          éclairs, reflets d'objectif, ambiances sonores — tout s'arrête avec le lecteur. Une lecture
          en pause est un instant d'observation ; une météo qui continuerait par-dessus serait votre
          invention, pas la soirée du témoin.</li>
        <li><strong>Hors de vue, rien ne tourne.</strong> Une scène qu'on a fait défiler, ou dans un
          panneau fermé, ne dessine ni ne calcule rien, et une lecture en cours est mise en pause.
          Elle est redessinée à son retour, et c'est le bouton de lecture qui relance la lecture.</li>
        <li><strong>Rien n'est inventé.</strong> Là où le relevé n'existe pas — avant 1940 pour la
          météo, avant 1957 pour les satellites, avant 2021 pour les éléments orbitaux —
          le champ reste modifiable et l'interface dit lequel des deux cas s'applique.</li>
              <li><strong>Le texte et l'image se suivent.</strong> Tant que le groupe Fichiers est ouvert, placer le curseur dans un objet de décor ou une forme du texte le sélectionne sur l'image, et le sélectionner sur l'image sélectionne ses lignes dans le texte (le groupe reste ouvert : le texte a la priorité sur le panneau de ce que vous cliquez). Les lignes modifiées depuis le chargement de l'enregistrement, ou depuis la dernière sauvegarde ou le dernier export, ont une barre bleue dans la marge et une teinte claire. <kbd>F7</kbd> va à la zone modifiée suivante, <kbd>Maj</kbd>+<kbd>F7</kbd> à la précédente. Ce que vous modifiez, ou annulez, sur le formulaire ou sur l'image est montré de la même façon dans le texte, qu'il ait le focus ou non. <kbd>Ctrl</kbd>+<kbd>F</kbd> (<kbd>Cmd</kbd>+<kbd>F</kbd>) cherche dans le texte, et remplace.</li>
              <li><strong>Tout peut se défaire.</strong> <em>Annuler</em> et <em>Rétablir</em>, en haut à droite de l'éditeur (dans un dossier, à droite de l'en-tête de l'événement ouvert), ou <kbd>Ctrl</kbd>+<kbd>Z</kbd> et <kbd>Ctrl</kbd>+<kbd>Maj</kbd>+<kbd>Z</kbd>, reviennent en arrière et en avant sur ce que vous avez changé, dans n'importe quel groupe et sur le rendu. L'historique est celui de l'éditeur de texte du groupe Fichiers, chargé la première fois que vous touchez à quelque chose, et oublié quand un autre enregistrement est chargé. Supprimer quelque chose (une forme, un élément de décor, un moment nommé), par sa poubelle ou avec <kbd>Suppr</kbd> ou <kbd>Retour arrière</kbd>, ne demande rien : annuler le remet.</li>
      </ul>
    </div>

  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Le fichier que vous remet Sauver</h2>
    <div class="prose-wide">
      <p><strong>Sauver</strong> vous remet un fichier JSON. Ce fichier <em>est</em>
        l'enregistrement complet : il n'y a ni compte, ni base de données, ni copie conservée ici.
        Hébergez-le où vous voulez. Ce qu'il contient, champ par champ, est sur la page du
        <a href="/docs/format/">fichier d'observation</a>.</p>
      <p>Ce que vous en faites ensuite a ses propres pages, avec des exemples à essayer et à
        copier : <a href="/docs/share/">partager une observation</a>, c'est-à-dire un lien à envoyer
        ou deux lignes de HTML dans votre page, et <a href="/docs/format/components/">les composants</a>,
        si vous voulez choisir celui que cette page charge.</p>
    </div>
  </div>
  </section>
`
  }

  private es(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">El editor</p>
    <h1>Registrar un avistamiento.</h1>
    <p class="lede">Todo lo que sigue funciona de verdad. Nada de lo que hagas aquí se envía a ningún
      sitio: el registro existe en tu navegador hasta que pulses <strong>Guardar</strong>, que te entrega
      el caso y sus observaciones, archivos que son tuyos.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded">
      <rr0-case-editor id="editor" in-place></rr0-case-editor>
    </div>
    <p class="small">Para abrirlo sobre un registro o un caso existente: añade <code>?file=</code> y su dirección completa, que empiece por https:// (<code>?sighting=</code>, su nombre anterior, sigue funcionando); por ejemplo
      <a id="sighting-edit" href="/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>,
      que se reproduce en <a id="sighting-play" href="/play/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/play/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>.</p>
    <p class="small player-status is-error" id="file-refused" hidden>Aquí solo se abre una dirección completa, que empiece por https://.</p>
      </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2 id="case">Un caso, y sus observaciones</h2>
    <p>La dirección puede ser el <code>case.json</code> de un caso. El editor muestra entonces <strong>el caso</strong> arriba, los eventos que contiene debajo, y el evento que se abre en ellos en el editor de su tipo. <code>&amp;track=</code> nombra la grabación en la que se abre.</p>
    <ul class="plain">
      <li><strong>El caso</strong> dice su título arriba, con <em>Informe</em>, <em>Leer</em>, <em>Compartir</em> y <em>Guardar</em> al lado; al principio de sus eventos vienen su <em>Título</em>, su <em>Fecha</em> (el mismo selector, el mismo calificativo y el mismo texto EDTF que el inicio de una observación) y su <em>Identificador</em>.</li>
      <li>Dos pestañas, cada una con su pictograma, como tiene el editor de una grabación: <strong>Eventos</strong> y <strong>Archivo</strong>. La pestaña Archivo muestra <code>case.json</code> como texto, que puede editarse (lo que se lee como un caso es el caso enseguida, lo que aún no se lee se señala y deja el caso como estaba), cargarse desde un archivo JSON o una dirección en lugar del caso abierto (con una pregunta antes si hay cambios sin guardar) y guardarse. Sus claves se completan según la descripción propia del caso, <a href="/case.schema.json"><code>case.schema.json</code></a>, generada desde el tipo como la de una grabación.</li>
      <li><strong>Eventos</strong> es el historial del caso: una tarjeta para cada cosa que contiene, en orden cronológico — los relatos de los testigos («Observación de Q. B.»), las lecturas que se hacen de ellos, cada una una grabación aparte, y las entrevistas («Entrevista a Q. B.»). Unas pastillas sobre la lista muestran u ocultan cada tipo, con cuántos contiene el caso, y el botón junto a <em>Añadir un evento</em> agrupa las lecturas bajo la observación que leen, plegadas o no (una elección que se recuerda, la misma que la del lector de casos). Una tarjeta abre su evento, y lo que se cambió en los demás se conserva. Si el ancho lo permite, la lista queda a la izquierda junto al evento abierto, que resalta: el asa de su borde cambia el ancho de su columna (un doble clic le devuelve su ancho, que se recuerda), hasta dejar solo las marcas de los eventos. Más estrecho, el evento ocupa el lugar de la lista, y <em>Caso</em> vuelve a ella. El evento abierto dice su tipo encima de su título, con <em>Deshacer</em> y <em>Rehacer</em> a su derecha. Un relato o una lectura se abre en el editor de una grabación; una entrevista, que no es una grabación, en un <code>&lt;rr0-interview-editor&gt;</code>: su título, los testigos con quienes se celebró (marcados entre los testigos del caso, al menos uno, a veces varios), cuándo, por qué medio (cara a cara, teléfono, videollamada, chat, correo electrónico, carta), quién la condujo (uno o varios entrevistadores) y su descripción. Tiene tres grupos, como el editor de una grabación: el <em>Resumen</em>, que contiene todo eso; los <em>Intercambios</em>, que leen la entrevista como un diálogo (quién dijo qué; el momento de cada turno en su información emergente; un pasaje retirado del archivo publicado aparece tachado en negro, con su motivo en la información emergente; un pasaje que cuenta un momento de la observación lleva un enlace que muestra la observación en ese momento, y la observación lista esos pasajes bajo ella, cada uno con un enlace de vuelta); y el <em>Archivo</em>, que contiene la transcripción de la entrevista con la dirección de su archivo, como texto para editar, cargar desde un archivo o una dirección y guardar. El archivo contiene todo lo que muestra el resumen, y los dos se mantienen iguales, se edite el que se edite.</li>
      <li>El <strong>identificador</strong> de un evento en el caso, por el que una lectura o una entrevista lo designa, no se escribe en el editor. Un evento al que el caso no da ninguno recibe uno: el que su grabación da a su testigo, si no uno sacado de su título (<code>observador-en-nassau</code>), si no del apellido del testigo (<code>trent</code>), seguido de <code>-2</code>, <code>-3</code>… si ya está tomado. Solo se cambia en la pestaña <em>Archivo</em>, en <code>case.json</code>, junto con las lecturas y entrevistas que lo designan. Se compone de letras, dígitos, guiones y guiones bajos, y ningún otro evento del caso puede tenerlo; una lectura que designa un identificador que ningún evento tiene se señala en la pestaña Eventos.</li>
      <li><strong>+ Añadir un evento</strong> abre, bajo el botón, lo que será el evento: su <em>Tipo</em> y lo que ese tipo pide. Una <em>Observación</em> es una grabación, en blanco, desde un archivo o desde una dirección, con su testigo y su fecha. Una <em>Lectura</em> pide de qué observación es la <em>Lectura de</em>, su título y su <em>Investigador</em>; lleva la fecha de hoy, que no se cambia, y el caso la lista marcada <code>interpretationOf</code>. En blanco, empieza como una copia de toda la escena del relato que lee. Una <em>Entrevista</em> se describe allí mismo: con quién se celebró (uno de los testigos del caso), un título y quién la condujo; la dirección de su transcripción se indica después. Escape o un clic al lado la cierra.</li>
      <li>La pestaña <strong>Análisis</strong>, junto a los eventos (con su propio icono en el reproductor del caso), reúne lo que atañe a todo el caso, cargado solo cuando se abre: las lecturas comparadas, las hipótesis sopesadas, lo que hacen del caso las herramientas de sus módulos (una orientación estadística, por ejemplo: cada valor enviado, y de dónde viene), y el informe. <strong>Informe</strong> exporta un informe del caso: las indicaciones de cada testigo y en qué se basan, las lecturas comparadas, los valores supuestos, constataciones y sensibilidad de cada lectura, y una figura del cielo de cada testigo con dónde sitúa cada lectura el fenómeno. Como página autónoma (<em>HTML</em>), impreso o guardado en <em>PDF</em> por el navegador, como datos (<em>JSON</em>, con todos los resultados calculados) o como tablas para una hoja de cálculo (<em>CSV</em>, en un zip). Se elabora a partir del caso tal como se está editando.</li>
      <li>La tarjeta de cada lectura dice su <strong>sensibilidad</strong>: cuántas indicaciones del testigo reproduce (solo las direcciones y tamaños que la grabación atribuye al testigo, juzgados con la incertidumbre de un testigo), y luego, desplegada, cuánto puede desplazarse cada valor que supuso antes de que reproduzca menos, frente a la incertidumbre de ese valor: <em>margen suficiente</em> o <em>ajuste fino</em>. En la pestaña <strong>Análisis</strong>, <strong>Lecturas comparadas</strong> las pone lado a lado, agrupadas por hipótesis sobre los testigos para los que se lee, con cuántos valores supuso cada una, la mejor primero (la que más reproduce, y con más solidez), u ordenadas por la columna cuyo encabezado se pulse, otra vez en sentido contrario; el reproductor del caso muestra lo mismo. De noche, un cuerpo que lleva luces se mide por la luz que producen en el ojo, según los tamaños de estrellas de Tycho Brahe prolongados más allá, una ley discutida que la sensibilidad señala.</li>
      <li><strong>La tarjeta de una lectura dice con qué se contrastó</strong>: cada una de sus pruebas con su marca (✓ se sostiene, ✗ falla, ? no se pudo probar), y su tarjeta en rojo cuando contradice lo establecido, en naranja cuando no está resuelta, en verde cuando todas sus pruebas se sostienen, sin color mientras nadie la ha probado. Además de las pruebas que escribe (<code>findings</code>), el editor la contrasta por sí mismo con su relato: su fecha y su lugar dentro de lo que se sabe de los del relato (la <code>range</code> de un valor), y su Sol, compuesto de su fecha, su hora, su lugar y su rumbo, que debe iluminar la escena como la muestra la imagen (<code>lighting</code>). En una lectura, el selector de fecha solo ofrece esas fechas, una fecha o un lugar introducidos más allá se devuelven al margen, una hora que la luz excluye a la más cercana de ese día que permite, y lo que aún contradice el relato marca su campo en rojo, con el porqué. Una lectura que dice cómo el fenómeno llegó a la imagen (<code>mechanism</code>) se coloca en su CONFIGURACIÓN MÁS FAVORABLE y se mide así: la mota puesta donde queda más cerca del fenómeno todo el tiempo, la gota empujada en el sentido que mejor lo sigue, el reflejo bajo el Sol que el relato permite que lo coloca más cerca. La distancia que subsiste es una prueba calculada en vez de escrita, y es esa configuración la que muestra la escena.</li>
      <li><strong>El candado</strong>, en la esquina de la tarjeta de un evento, congela el evento, y el icono contiguo lo clona — solo una grabación, ya que volver a oír a un testigo es celebrar otra entrevista. Congela una reconstrucción en cuanto un trabajo se apoye EN ella: una entrevista celebrada para saber qué hace el testigo de ella, una hipótesis contrastada con ella. Ya nada se escribe en ella ni puede borrarse, una nota sobre su editor dice por qué (con <em>Descongelar</em>), y su tarjeta lleva <em>Congelado</em> con el borde atenuado. Lo que el editor tenía se escribe antes, para que la congelación conserve lo que está en pantalla y no lo que estaba en el archivo. <em>Clonar</em> la copia bajo un identificador propio y abre la copia, que es la que se continúa; el original queda tal cual, congelado si lo estaba, que es toda la razón de un clon. El clon de una lectura conserva lo que lee y de quién es.</li>
      <li>La <strong>papelera</strong>, en la misma esquina, quita ese evento del caso, tras preguntar; el archivo de una grabación no se borra. Una observación que una lectura aún lee no se puede quitar: elimine antes sus lecturas. Un caso conserva al menos una grabación.</li>
      <li><strong>Guardar</strong>, arriba del caso, solo está activo cuando hay algo que guardar. Escribe un zip del caso y de cada observación a su lado; la flecha contigua abre su opción, <em>Guardar también las observaciones</em>, que, desmarcada, escribe solo <code>case.json</code>. El <em>Guardar</em> de la pestaña Archivo pregunta lo mismo.</li>
      <li><strong>Leer</strong> muestra lo que se edita tal como lo ve un lector, en lugar del editor, sin guardar nada: el lápiz del lector vuelve al editor tal como se dejó, con su historial y el evento abierto.</li>
      <li>Todo está en un caso, también una sola observación. Una grabación abierta sola (un archivo, una dirección) se abre en un caso creado a su alrededor, y un inicio en blanco es un caso con una observación en blanco. Una grabación leída desde una dirección se queda allí, con su propio nombre, y el caso se sitúa a su lado: sus direcciones relativas (un modelo, una imagen) conservan su sentido, y <em>Compartir</em> da esa dirección mientras el caso no contenga nada más. No hay nada que guardar hasta que algo cambie; guardada, la grabación va con el <code>case.json</code>.</li>
      <li>Un punto ● tras la última pestaña de la observación indica que la observación abierta tiene cambios sin guardar; <em>Guardar</em> activo indica que el caso los tiene. Mientras sea así, el editor pide confirmación antes de abandonar la página o reemplazar la grabación.</li>
    </ul>
    <p>Es <code>&lt;rr0-case-editor&gt;</code>, que contiene el editor de una grabación y se la presenta de una en una.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 id="manual">Tres gestos para un primer registro</h2>
    <ol class="steps">
      <li>
        <h3>Decir cuándo y dónde</h3>
        <p>Rellena la <strong>Posición</strong> del testigo y la <strong>Fecha</strong>. En ese momento aparece el
          cielo: el Sol, la Luna y su fase, los planetas, las estrellas de aquella noche; y el
          registro meteorológico de esa hora se obtiene por sí solo. Empezar por ahí significa dibujar
          sobre el cielo real y no sobre un lienzo vacío.</p>
      </li>
      <li>
        <h3>Dibujarlo</h3>
        <p>Abre el grupo <strong>Fenómeno</strong>. Añade una forma con el <strong>+</strong> de su lista: un <em>óvalo</em>, un <em>polígono</em> o una forma ya hecha (triángulo, platillo, cigarro, chevrón, luz). Luego ajusta su
          color, su transparencia, su halo, lo deslumbrante que era y lo difuminados que parecían sus
          bordes. Arrastra sus tiradores sobre el lienzo para darle tamaño; los vértices de un polígono
          pueden añadirse, moverse y eliminarse uno a uno.</p>
      </li>
      <li>
        <h3>Darle movimiento</h3>
        <p>Lleva el cursor de reproducción a un instante de la observación y coloca la forma donde
          estaba entonces: arrástrala, dimensiónala con sus tiradores o edita sus campos. Cada uno de
          esos gestos escribe un <strong>keyframe</strong> en ese instante. Repítelo en otro instante y la
          reproducción pasa de uno a otro interpolando: dos o tres bastan a menudo para una línea recta
          o una deriva lenta. Para una trayectoria que dos keyframes no trazarían, pulsa mejor
          <strong>Grabar</strong> y mueve el puntero sobre el lienzo siguiéndola, y luego
          <strong>Detener</strong>: la reproducción repite el gesto a lo largo de la duración
          <em>real</em> de la observación, así que un avistamiento de cinco minutos dura cinco minutos,
          no el segundo que duró el gesto.</p>
      </li>
    </ol>
    <p class="small">Bajo la barra de reproducción, una marca señala cada fotograma clave de lo que
      edita el grupo abierto (las formas seleccionadas, el testigo, el tiempo, el sonido; todos ellos
      desde los demás grupos), y una marca ámbar más alta cada momento con nombre. Una pulsación a pocos
      píxeles de una de ellas cae exactamente sobre ella, la barra la nombra bajo el puntero, y
      <strong>◂◆</strong> / <strong>◆▸</strong> van a la anterior o a la siguiente: así se modifica un
      fotograma clave existente en lugar de crear uno nuevo a pocos milisegundos de él.</p>
    <p class="small">Una fila de etiquetas bajo el render enumera todo lo que el registro afirma
      realmente, y solo eso. Haz clic en una para ir al campo del que procede. Un valor aportado por
      una fuente de datos y no por ti aparece marcado como tal.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Los diez grupos</h2>
    <p class="lede prose-wide">Se abre un solo panel a la vez, para que el render siga en pantalla
      mientras editas.</p>
    <p class="prose-wide">Los grupos son las pestañas del editor (bajo el render en una columna, a todo su ancho en dos), cada una con su pictograma, subrayadas con el color de su estado:
      verde cuando el grupo está completo, naranja mientras queda algo por responder, rojo cuando algo en él es erróneo. Si el ancho lo
      permite (la pantalla de un ordenador), el editor tiene dos columnas: a la izquierda, los títulos de las subsecciones del grupo abierto,
      cada uno con su pictograma; a la derecha, el render y, debajo, la subsección elegida a la izquierda, sola. Un grupo en partes (Cielo,
      Fenómeno) lista allí sus partes. El asa del borde de esa columna cambia su ancho (un doble clic le devuelve su ancho, que se recuerda),
      hasta dejar solo sus pictogramas. Más estrecho, cada subsección aparece plegada en su título, que la abre, y un campo al que se le
      envía abre la suya. Los ajustes menos usados de una subsección esperan al final, bajo <em>Más ajustes</em>.</p>

    <div class="group-docs">
      <div class="group-doc">
      <h3>Resumen</h3>
      <p>Indica de qué trata este registro: un
        <strong>ID</strong>, una <strong>Descripción</strong>, unas <strong>Etiquetas</strong>. El ID es
        el propio de este relato, el día y luego quién lo vio (<code>1964-04-24-ZamoraLonnie</code>); un
        registro no nombra su caso, es <a href="/docs/format/#several-observers-the-case">el caso</a>
        el que nombra sus relatos y da a una página su selector de testigo.</p>
    </div>

    <div class="group-doc">
      <h3>Testigo</h3>
      <p>Quién dio el relato y, no menos importante, <strong>a través de qué lo
        observó</strong>. Un ojo no es un objetivo: la visión a simple vista transforma un ángulo en un
        ángulo, una cámara lo transforma en <code>f·tan θ</code>, y ambos dibujan encuadres realmente
        distintos. Elige una cámara y quedan disponibles los campos <strong>Distancia focal</strong>,
        <strong>Apertura</strong>, <strong>Exposición</strong> y <strong>Enfocado a</strong>, cada uno desactivado donde el aparato lo fijaba, porque el dueño de una
        cámara compacta de foco fijo no tenía nada que elegir. Los instrumentos ajenos a la fecha de la
        observación quedan fuera de la lista, salvo el que el registro ya nombra, que se conserva y se
        señala. Un aparato que graba toma también su <strong>sensibilidad</strong> (ISO): vacía, un teléfono la ajusta solo; indicada, se ajusta a mano, como en su modo manual. Y la <strong>medición de la luz</strong> de un teléfono dice cómo leyó la luz: la media de toda la imagen (teléfonos antiguos, videocámaras), que quema en blanco una luz viva en una imagen oscura, o protegiendo las altas luces (teléfonos recientes, por defecto), que mantiene naranja un farolillo a veinte metros y oscurece el resto de la noche.</p>
      <p><strong>Película</strong>: para un aparato que usa una, la lista propone las de su formato, con las que no estaban a la venta el año de la grabación en gris y sus fechas. Una película da la sensibilidad y la respuesta a la luz, blanco y negro incluido. La lista solo contiene lo que una fuente fecha: una película ausente es una que nadie ha buscado todavía. <strong>Cámara de 35 mm, vista en televisión</strong> añade lo que añade una copia así: contraste, desenfoque, polvo, temblor y grano.</p>
      <p>El encuadre de una cámara se inscribe en el elemento con sus propias proporciones, con bandas
        negras, y su campo pasa a ser el predeterminado; el ojo, o una cámara de modelo desconocido, se
        dibuja en 16:9 con un campo vertical de 60°. Cambiar de instrumento reproyecta las formas:
        conservan sus ángulos, así que se desplazan además de cambiar de tamaño. La exposición se
        mantiene dentro de lo que permitía el aparato (de 1/1000 a 8 s para una cámara desconocida,
        10 s para un teléfono); solo las réflex de 35 mm tienen posición B, hasta una hora. Una pose
        larga se dibuja de inmediato tal como la mostraba el visor, y luego se va completando en
        fotografía a medida que la escena se asienta.</p>
      <p>El <strong>Alabeo</strong> está aquí y no con el lugar, porque indica cómo se
        <em>sostenía</em> el aparato (una cámara torcida, una cabeza inclinada), no dónde estaba el
        testigo.</p>
      <p>Un aparato que registra una imagen pone los <strong>reflejos de su objetivo</strong> sobre cada luz: copias más débiles y
        desenfocadas sobre la recta que pasa por el centro de la imagen, simétricas respecto a él para el reflejo principal de un teléfono.
        Bajo el instrumento, <strong>A través de</strong> indica qué había delante del objetivo (un filtro, una ventana, un parabrisas, cada
        uno con un reflejo o un doble de cada luz), y <strong>Gotas en el cristal</strong>, <strong>Vaho</strong> y <strong>Suciedad</strong>
        (de 0 a 1) qué había sobre ese cristal, cada uno con un halo alrededor de cada luz. Vacías, las gotas siguen la lluvia o la nieve del
        tiempo, salvo si se marca <strong>A cubierto de la lluvia</strong>. Señalar un reflejo en la imagen nombra la luz de la que viene y
        traza el camino hasta ella; con Alt pulsado, una gota en el cristal se nombra a sí misma en lugar de lo que hay detrás.</p>
      <p>Un aparato <strong>térmico</strong>, la <strong>Torreta térmica aerotransportada</strong> (la torreta de sensores de un dron o de un avión, tal como la muestran los vídeos PURSUE), registra la temperatura de las cosas en lugar de su luz, y la imagen la dibuja una pasada propia, cargada solo para él. Su sensibilidad, su película y su medición de la luz se ocultan: <strong>Ganancia</strong> y <strong>Polaridad</strong> ocupan su lugar, cada una la del aparato si se deja así. La ganancia es <em>automática (lineal)</em>, una recta por la media de la imagen que la sigue, <em>ecualizada (meseta)</em>, que muestra unos pocos kelvin dentro del suelo tan bien como el salto hacia el cielo, o <em>manual</em>, con un <strong>Nivel</strong> (la temperatura en gris medio, la del aire en superficie si se deja vacío) y un <strong>Rango</strong> (los kelvin del negro al blanco, 20 si se deja vacío). <em>Blanco caliente</em> muestra más claro lo más caliente, <em>negro caliente</em> lo más frío. La escena se dibuja a las temperaturas del aire y del mar del tiempo (<code>temperatureC</code>, <code>seaSurfaceTemperatureC</code>), con el Sol calentando lo que tiene enfrente; una imagen térmica no tiene reflejos fantasma ni sombras.</p>
    </div>

    <div class="group-doc">
      <h3 id="location">Posición del testigo</h3>
      <p>No hay pestaña Lugar: un testigo que se desplaza no tiene un único lugar. Dónde estaba un testigo es la sección <strong>Posición</strong>
        de la pestaña <strong>Testigo</strong>, para el testigo elegido en su lista, el de este relato u otro de la escena.</p>
      <p>Un relato nombra un lugar, no da coordenadas. Así que escribe el nombre y pulsa
        <strong>Localizar</strong>: la latitud y la longitud se rellenan con el geocodificador de
        OpenStreetMap, todos los candidatos siguen en la lista, y elegir otro desplaza al testigo. Lo
        que se guarda es el nombre <em>completo</em> que se resolvió, para que un lector posterior
        llegue al mismo punto. Mueve una coordenada a mano y un nombre procedente de una búsqueda se
        vuelve a derivar, o se borra: un nombre que describiera un sitio donde el avistamiento ya no
        está sería una afirmación falsa por escrito. Un nombre que tú mismo hayas escrito se conserva
        tal cual y nunca se sustituye, aunque ninguna búsqueda lo encuentre.</p>
      <p>La <strong>Orientación</strong> es la dirección hacia la que se mira, la <strong>Inclinación</strong>,
        cuánto hacia arriba o hacia abajo, y la <strong>Altitud</strong> se mide sobre el nivel del mar,
        con el suelo de ese lugar como mínimo: un testigo en los Alpes no está a 0 m. Las fuentes de
        relieve y de imágenes se eligen tras el engranaje de la pestaña <strong>Entorno</strong>, que dibuja lo que dan; el cielo
        nocturno está en la pestaña <strong>Cielo</strong>, y lo que se oye alrededor en <strong>Entorno</strong>.</p>
      <p>Posición, rumbo e inclinación se escriben en el cabezal de reproducción, como un fotograma
        clave de la trayectoria del testigo: ajústalos en otro momento y el testigo se desplaza o
        gira entre ambos.</p>
      <p>El <strong>mapa</strong> sobre el render hace lo mismo con la posición: haz clic en el
        terreno y el testigo se sitúa allí en el cabezal de reproducción, exactamente como si se
        hubieran escrito ambas coordenadas. La rueda hace zoom alrededor del puntero, un arrastre mueve
        el terreno, y <strong>+</strong>, <strong>−</strong> y <strong>⤢</strong> (volver a la
        trayectoria completa) están ahí para quien no tenga ni lo uno ni lo otro.</p>
    </div>

    <div class="group-doc">
      <h3>Fecha</h3>
      <p>Un inicio, un final, una duración y una <strong>Zona horaria</strong>, que es la regla y no
        la cifra. Elige la zona propia del testigo y el desfase se deriva de las reglas de esa zona
        <em>en la fecha de la observación</em>: Valensole en julio de 1965 da UTC+1, no el UTC+2 de hoy,
        porque Francia no reintrodujo el horario de verano hasta 1976.</p>
      <p>La zona se rellena a partir de las coordenadas, y nunca sustituye a una que tú hayas
        elegido. Los límites de las zonas son toscos (Montgomery, Alabama, cae en America/Chicago, que
        tenía horario de verano en 1948 cuando Alabama no lo tenía), así que ambos son una sola cosa dicha en los dos sentidos, mantenida en fase: elija una zona y el desfase la sigue; escriba un desfase y se elige una zona que lo marque ese día (la del lugar cuando encaja). La única otra opción es <em>desconocido</em>, que no tiene desfase, y un número que ninguna zona marca ese día se rechaza. Un desfase que ningún reloj a esa longitud habría
        podido llevar se señala, con la hora solar del meridiano en su información emergente. Editar
        cualquiera de las dos fechas elimina una duración explícita en cuanto ambas fechas dan por sí
        solas una duración exacta.</p>
      <p>Cada fecha es o bien <strong>precisa</strong> — un selector, para un instante completo exacto — o bien dicha en <strong>EDTF</strong>, un texto, para todo lo que un selector no sabe decir: un año solo, un mes, una hora sin fecha, o cualquier fecha en duda, que termina con <code>?</code> (incierto), <code>~</code> (aproximado) o <code>%</code> (ambos). El botón de al lado dice cuál es y cambia de una a otra, poniendo el cursor en el campo, como un clic en la etiqueta de la fecha. Pasar el cursor sobre el texto muestra, en su información emergente, lo que se entendió («→ julio de 1965 — incierto»), y un <strong>(?)</strong> en el campo lista la sintaxis. La mayoría de los archivos necesitan EDTF: de 241 casos de rr0.org, el 43 % indica solo un año y apenas el 17 % una fecha con hora. La fecha de un caso es el mismo campo. La <strong>duración</strong> se dice igual: precisa, un número de segundos, o tal como se enunció — una duración ISO 8601 con una duda o un rango (<code>PT10M~</code>, <code>PT5M/PT10M</code>) — y, entre paréntesis después, la única duración a la que se reproduce la simulación.
      <p><strong>Momentos</strong> nombra el instante del cabezal de reproducción (A, B, C…, como hacen
        los croquis de los casos), con una frase sobre lo que ocurre entonces. Elegir uno en la lista
        lleva hasta él; <strong>🎯</strong> vuelve al que se muestra, cosa que la lista no puede hacer
        una vez que la reproducción lo ha dejado atrás.</p>
    </div>

    <div class="group-doc">
      <h3>Entorno</h3>
      <p>Lo que había alrededor del testigo, a una distancia real hacia el este y el norte:
        edificios con sus plantas y ventanas, árboles, farolas, vehículos, aeronaves y <strong>otros
        testigos</strong>. Es lo único que puede poner una cifra a una distancia: si el objeto pasó
        <em>por detrás</em> de ese hangar, estaba al menos así de lejos; si pasó <em>por delante</em>
        de ese árbol, como mucho. Cada cruce acota por un lado la anchura real del objeto para todo el
        registro; el resultado aparece bajo el tamaño aparente, y dice «desconocida» cuando nada cruza
        su línea de visión, que es la respuesta honesta para la mayoría de los avistamientos.</p>
      <p><strong>El decorado llega solo, donde un lugar ha sido levantado.</strong> Cuando das un lugar al registro (por su nombre, por sus coordenadas o moviendo al testigo), el editor pregunta al levantamiento que lo cubre qué hay en cien metros a la redonda, y pone cada árbol, edificio, puente y vano de línea eléctrica en la lista, en su lugar, altura y anchura medidos: en Francia, el LiDAR HD del IGN (un barrido aéreo de todo el país) para árboles y edificios, y su mapa para puentes y líneas aéreas, con su tensión. Nada que pulsar. Una línea bajo la lista dice cuántos se encontraron, y una elección a su lado dice de qué levantamiento viene: <em>IGN LiDAR HD + BD TOPO</em> (por defecto, el que más sabe), el láser solo, el mapa solo, o <em>Archivo</em>, que mantiene el decorado que dice el registro y ya no pide ningún levantamiento, aunque el testigo se mueva (la elección es del registro, y remite a su elemento de la pestaña Archivos), o <em>Ninguno</em>, que deja el decorado a tu cargo y quita lo que un levantamiento había traído (Deshacer lo devuelve; lo que colocaste se queda; el navegador recuerda la elección: consultar envía el lugar a ese servicio). Elegir otro levantamiento lo consulta de inmediato sobre el lugar donde está el registro, y sustituye lo que trajo el primero. En otros sitios, y donde ningún levantamiento cubre el lugar, no se pregunta nada y no se dice nada.
        Lo que se toma es del día del levantamiento, que no es el del registro: consérvalo, muévelo, cámbiale el tamaño o elimínalo, como cualquier otra cosa. De cada tipo no aporta nada donde has colocado alguno tú (lo que colocaste se queda), y nunca se añade a un registro que solo se ha cargado. Mover al testigo a otro lugar sustituye lo que un levantamiento aportó para el primero, y nada más.</p>
      <p>El levantamiento también <strong>nombra</strong> lo que conoce por su nombre. Un edificio toma el nombre de la zona que el mapa le da (<em>Mairie de Saint-Lô</em>, una oficina de correos, un campanario), numerándose las partes de uno; un puente se nombra por la carretera que lleva (<em>Puente (Rue de Carentan)</em>), un vano de línea por su tensión; los demás se numeran como todo lo que añades. En Francia las <strong>carreteras</strong> de la escena vienen del mismo mapa, con sus nombres, en lugar de OpenStreetMap, que con demasiada frecuencia no respondía. Los edificios, como los árboles, se asientan en el suelo más bajo bajo ellos, pues se construyen en la pendiente; y un vano de línea toca el suelo en sus dos postes.</p>
      <p>El <strong>radio</strong> junto a la elección dice hasta dónde alrededor del testigo se consulta el levantamiento, de 20 m a 3 km (100 m por defecto, y el navegador lo recuerda): un radio mayor trae los edificios, puentes y líneas más lejanos, tomados del mapa. El láser, que da los árboles, solo se consulta dentro de 150 m. Fuera de Francia, donde el láser no ha volado, los edificios vienen de OpenStreetMap (todo lo que sus voluntarios escribieron de un edificio se dibuja: altura, tejado, colores; el resto es un edificio ordinario), sin árboles; se elige en la lista de levantamientos para tenerla en cualquier parte.</p>
      <p>Las <strong>farolas, semáforos, pasos de peatones y señales</strong> llegan con cualquier levantamiento, de OpenStreetMap; en París las farolas vienen del inventario de la propia ciudad (Paris Data), cada lámpara en su sitio con el color y el flujo de su luz, el naranja de una lámpara de sodio como el blanco de un LED. OpenStreetMap suele ser lento o estar caído: la línea bajo el levantamiento dice entonces que se espera el alumbrado, y lo planta cuando llega, sin que tengas que hacer nada (un paso del historial), o dice que no está disponible por ahora, con un botón <strong>Reintentar</strong>.</p>
      <p>Mientras se busca el decorado, un <strong>indicador de carga</strong> cubre la imagen; elegir «Ninguno» en la lista de levantamientos detiene la espera (lo que el levantamiento responda después se descarta). Lo tomado está <strong>fechado</strong>: la línea de estado da el día del vuelo del láser, de la foto aérea y de la última edición del mapa, y cada objeto conserva el día más reciente del que se extrajo (<code>surveyedOn</code>). Cuando ese día es <strong>posterior a la observación</strong>, una advertencia lo dice, y sigue diciéndolo si después se cambia la fecha de la observación: el decorado es entonces una referencia, no lo que había allí.</p>
      <p>El <strong>tejado</strong> de un edificio también se lee: en el láser, un tejado de dos o cuatro vertientes (y hacia dónde corre su cumbrera) o plano, con el edificio llegando entonces hasta la cumbrera; en la foto aérea, su color (teja, pizarra, zinc), tomado sin el verde de los árboles que lo cubren. Un tejado que el levantamiento no sabe leer sigue siendo una simple caja, no una suposición.</p>
      <p>Los <strong>muros</strong> se dibujan como muros: el color del material que el mapa enuncia para ellos (piedra, ladrillo, hormigón, bloque, madera; un enlucido claro, algo distinto de una casa a otra, donde no enuncia ninguno, es decir, dos edificios de cada cinco), con ventanas en cada planta y una puerta en la planta baja de la cara frontal. Son las ventanas típicas de una fachada, no las de esa casa, y algunas están encendidas cuando el Sol está bien bajo el horizonte: cerca de la mitad por la tarde, casi ninguna de las tres a las cinco de la madrugada, algunas más al amanecer, según la hora del reloj (siempre las mismas ventanas, así que las encendidas a las tres lo están también a las veintiuna). Las horas siguen la encuesta de empleo del tiempo del INSEE (2009-2010: la mitad de las parejas duerme a las 22:40 y la mitad está levantada a las 7:00, nueve de cada diez duermen de 1:00 a 6:00); la curva entre esos puntos, los dos de cada cien siempre despiertos y la mitad de las ventanas encendidas cuando todos están despiertos son hipótesis. Todo lo de los muros y el tejado (su color, muros lisos, la forma del tejado, su altura y su cumbrera) se puede editar después en las propiedades del edificio, como cualquier otro decorado.</p>
      <p><strong>Haz clic en un objeto de la imagen para seleccionarlo:</strong> el grupo Entorno se abre sobre él, enmarcado, listo para moverlo, dimensionarlo o girarlo. Mantén <kbd>Mayús</kbd>, <kbd>Ctrl</kbd>, <kbd>Alt</kbd> o <kbd>Cmd</kbd> al pulsar y lo que gira es la vista, como sobre el suelo desnudo: la manera de girarla desde un bosque, donde cada pulsación cae sobre un árbol. Girar la vista fija la pose de la cámara en el instante mostrado; mantén <kbd>Alt</kbd> mientras gira y esa clave fija la vista de este solo instante: el giro de la cámara hacia ella y desde ella queda fuera de la imagen, que la exposición de una cámara de cine barrería si no. Una leyenda sobre la escena lo dice mientras la vista gira, y lo que el arrastre cambia se muestra sobre ella a medida que lo hace: la orientación en grados, con los puntos cardinales en el horizonte, y el horizonte con la inclinación. Pasar el puntero sobre la escena no muestra ni lo uno ni lo otro.</p>
      <p><strong>Varios testigos y sus puntos de vista.</strong> Un testigo colocado aquí puede
        llevar la URL de su <em>propio</em> registro, y un clic derecho sobre él en la escena ofrece
        verlo: eso carga su relato y te sitúa donde él estaba, mirando hacia donde él miraba.
        Dos personas a cien metros una de otra no vieron lo mismo, y poder pasar de una a otra es lo que
        hace que eso deje de ser una afirmación y se convierta en algo que comprobar. El botón
        <strong>🎯</strong> hace la versión reducida de lo mismo: gira al testigo actual hacia lo
        que esté seleccionado.</p>
      <p>Publicados juntos, esos registros se convierten en el selector de testigo que recibe un
        lector: véase <a href="/docs/format/#several-observers-the-case">el caso</a> que los enumera.</p>
      <p>Más allá de la posición y el tamaño, un objeto tiene las <strong>propiedades de su tipo</strong>, dibujadas según lo que el tipo dice que deja ajustar: plantas, muros y tejado para un edificio, y su <strong>Interior</strong>: la ventana donde está el testigo (su fachada, su planta y su vano, y hacia dónde mira), y el estado de cada ventana, elegida con un clic sobre ella en la escena o designada por su fachada, su planta y su vano (abierta, persianas, cortinas, lámpara encendida o apagada sea cual sea la hora, intensidad y tono de su luz); las ventanas de un coche, cuyo parabrisas y luneta trasera nunca se abren; la luz, el tablero y la barandilla de un puente; los postes y el hilo de una línea aérea. Un campo vacío no dice nada y muestra, en gris, el valor que usa la escena. Un modelo lleva sus propios colores: el <strong>Color</strong> único solo se ofrece para las formas básicas; un modelo puede ofrecer en su lugar el color de una de sus partes —el traje de una figura, las hojas de un árbol— o un interruptor de una de sus partes —el tren de aterrizaje recogido de un avión— y cualquier otro ajuste propio, que aparecen aquí del mismo modo.</p>
      <p>El decorado también puede <strong>moverse</strong> (un avión que cruza el cielo, un coche que
        pasa) y llevar <strong>luces</strong> con cadencias de destello reales y reglamentarias: balizas
        anticolisión de 40 a 100 por minuto, luces de emergencia de 60 a 120. En una exposición larga
        esa cadencia se dibuja: las lámparas fijas dejan líneas, las intermitentes dejan puntos a
        intervalos regulares, y así es exactamente como se distingue la fotografía de un avión de línea
        de la de algo que no parpadea.</p>
      <p>Los <strong>juegos de luces ya preparados</strong> que se ofrecen para un objeto son los que convienen al modelo con que se dibuja, a la escala de la máquina: a un avión de línea no se le ofrecen los de un helicóptero, un coche de policía recibe sus balizas. El modelo dice también qué ruido hace una aeronave en vuelo (un A350 se oye como un gran avión, un sustituto de algo cuyo ruido nadie refirió es silencioso) y da su motor a un vehículo.</p>
      <p>Las <strong>luces de un vehículo</strong> son un ajuste y no un interruptor, porque no todo el mundo las enciende, ni como debe: <strong>apagadas</strong>, <strong>luces de posición</strong> (que muestran el vehículo y no iluminan nada), <strong>luces de cruce</strong>, <strong>luces de carretera</strong> (lejos, estrechas, deslumbrantes) o <strong>faros antiniebla</strong> (bajos y anchos). Se elige en el grupo <em>Estado</em> del objeto, en el instante en que se quiere que cambie: se escribe como un fotograma clave, como el interruptor de las lámparas, y vale hasta el siguiente. Un haz ilumina de verdad la carretera, los arcenes, los árboles y las paredes delante del vehículo. <strong>Auto</strong> enciende solo las luces de cruce desde el crepúsculo, que es lo que hace un conductor. Sitúe al testigo en un vehículo o una aeronave y es aquel en que va: lo oye desde dentro y su haz ilumina la carretera delante de él; sin trayecto propio, va adonde va él.</p>
    </div>

    <div class="group-doc">
      <h3>Cielo</h3>
      <p>El único grupo que no es relato. El tiempo atmosférico es un hecho medible en un lugar y un
        instante, y los grupos Lugar y Fecha ya indican ambos; por eso se consulta en ERA5, el
        reanálisis del ECMWF, y se muestra <em>en solo lectura</em> sobre una línea que nombra el
        conjunto de datos y el instante UTC exacto descrito. Una zona horaria equivocada se nota ahí
        antes de notarse en el cielo.</p>
      <p>Elegir <strong>Archivo</strong> en lugar de <strong>Open-Meteo</strong> (en <strong>Fuentes de datos</strong>, tras el engranaje arriba a la derecha del grupo, <strong>Tiempo</strong>, en el grupo <strong>Cielo</strong>) lee el tiempo del archivo del registro (dentro de él, o en un archivo junto a él: véase la pestaña Archivos) y ya no lo pide a nadie: los valores siguen siendo los que eran, con el registro del que vienen, y los campos se vuelven editables; cambiado, el tiempo pasa a ser el del testigo y el registro deja de nombrarse. Un registro que nombra una fuente se reproduce exactamente como se compuso y nunca se vuelve a consultar, así que un caso publicado se lee igual sin conexión.</p>
      <p>Una consulta escribe un fotograma clave meteorológico al inicio, en cada hora en punto y al
        final del registro, cada uno allí donde está el testigo en ese momento; la pista se vuelve a
        disponer cuando cambia la duración del registro.</p>
      <p>El grupo tiene sus propias partes, pestañas subrayadas con un pictograma cada una (en la columna de la izquierda cuando el editor tiene dos), con una sola abierta a la vez como los propios grupos. Las tres primeras son
        <strong>Precipitación</strong> (su tipo y su intensidad, y la casilla
        <strong>Tormenta</strong>, que es donde un código meteorológico indica una tormenta eléctrica,
        junto a la lluvia y el granizo, y que activa los rayos y el trueno con su retardo real),
        <strong>Nubes</strong>, y <strong>Viento</strong>, la dirección hacia la que sopla y su
        velocidad, que es lo que arrastra toda nube que no tenga viento propio.</p>
      <p>Las nubes son la parte <strong>Nubes</strong> de este grupo. Un cielo consultado llega como
        tres capas, las bandas baja, media y alta del registro; un cielo descrito por el testigo
        tiene tantas como vio. Cada número del panel se escribe en el registro en cuanto es válido, y la
        primera edición pone en pausa la reproducción, de modo que nada se consigna con el cabezal en
        movimiento.</p>
      <p><strong>Alcance de los cambios</strong> decide a qué se refiere una edición. <em>Instante actual</em> escribe un fotograma clave meteorológico en el cabezal de reproducción, o actualiza
        el que ya está ahí: así cambia un cielo durante la observación (ajustar la capa al inicio,
        avanzar, volver a ajustarla). <em>Toda la observación</em> aplica la única propiedad que
        cambias a todos los fotogramas clave existentes, dejando los demás como estaban, que es lo que se
        quiere para «era cúmulo, no estrato».</p>
      <p><strong>Capa</strong> las enumera por rango, tipo y base. <strong>Añadir capa</strong> coloca
        una capa de cúmulos a medio cubrir a 1 500 m para que la remodeles; <strong>Eliminar capa</strong> quita la seleccionada. Una capa conserva su identidad de un fotograma clave a
        otro, así que añadir una a los 40 segundos la hace aparecer en fundido desde el fotograma clave
        anterior en lugar de surgir de golpe.</p>
      <p>Luego vienen los campos propios de la capa: <strong>Tipo de nube</strong> (cúmulo, estrato,
        estratocúmulo, cirro, desconocido; da forma a las cimas, y un cirro es la capa que produce
        halos), <strong>Base</strong> y <strong>Espesor</strong> en metros sobre el terreno de
        referencia, <strong>Cobertura</strong> como el porcentaje de cielo que realmente cubre,
        <strong>Tamaño de las nubes</strong> como la anchura de una nube en metros (independiente de la
        cobertura, de modo que un mismo porcentaje puede ser muchas nubes pequeñas o unas pocas
        grandes), <strong>Densidad</strong> (de 0, transparente, a 2) y <strong>Oscuridad</strong> (de
        0, blanca, a 1). <strong>Dirección del viento de la capa</strong> y <strong>Velocidad del viento de la capa</strong>
        sirven para una capa que se mueve de forma distinta al viento en superficie, como suele hacer
        la alta; vacías, significan el viento general. <strong>Semilla del patrón</strong> elige otra
        disposición de los mismos números, cuando la dibujada pone una nube donde el relato dice que no
        la había.</p>
      <p><strong>Nubes individuales</strong> sirve para la que el relato sitúa: aquella tras la que
        pasó el fenómeno, la que estaba allí y en ningún otro sitio. <strong>Añadir nube individual</strong> coloca una en la capa, delante de donde miras, a la base de la capa.
        Se dibuja como una más de la capa (la misma textura, los mismos bordes) y solo se diferencia de
        sus vecinas en que está exactamente donde tú dices, incluso con la cobertura de la capa al
        0 %. <strong>Apuntar a la nube</strong> gira al testigo hacia ella. <strong>Eliminar nube</strong> la quita.</p>
      <p>Marca <strong>Seleccionar y arrastrar nubes en el cielo</strong> y la propia imagen se
        convierte en el control: haz clic en una nube para seleccionarla, arrástrala para moverla (en
        el plano que tienes enfrente, de modo que conserva su distancia mientras su rumbo y su altitud
        siguen al puntero, y nunca baja por debajo del suelo). Desmárcalo y los clics vuelven a ser del
        reproductor. Los campos numéricos hacen el resto, y lo hacen con exactitud: <strong>Posición este</strong> y <strong>Posición norte</strong> en metros desde donde empezó el testigo;
        <strong>Base de la nube</strong>, <strong>Espesor de la nube</strong>, <strong>Anchura de la nube</strong>,
        <strong>Profundidad de la nube</strong> y <strong>Rotación de la nube</strong>; <strong>Densidad de la nube</strong>, y una
        <strong>Oscuridad</strong> que, vacía, es la de la capa. Ponle dos fotogramas clave y deriva,
        crece o se oscurece entre ambos; además, se deja llevar por el viento de la capa como cualquier
        otra nube.</p>
      <p>Cualquier edición de nubes aparta el tiempo del registro meteorológico: la fuente se retira y
        ninguna consulta posterior puede sobrescribir lo que has ajustado. Vuelve a elegir
        <strong>Open-Meteo</strong> como fuente y regresan las tres capas del registro, en
        lugar de las tuyas. La única excepción es <strong>Alineación de los cristales</strong>, que
        solo se ofrece en una capa de cirros: ningún registro meteorológico la mide, así que sigue siendo
        editable con ERA5 seleccionado. Los cristales que dan tumbos producen un anillo desnudo; las
        placas horizontales y las columnas que ruedan producen parhelios, arcos y un pilar.</p>
      <p>Debajo está la línea <strong>«Cielo:»</strong>, en solo lectura, y que ni siquiera es una
        consulta. Una lluvia de meteoros es una posición en la órbita terrestre y la órbita de un cometa
        es un problema resuelto, así que la fecha y el lugar bastan para decidir ambas cosas. Indica qué
        más había en ese trozo de cielo: la lluvia y su tasa sobre el fondo esporádico, el cometa y su
        magnitud, cualquier nova o supernova cuya curva de luz registrada cubra esa noche (el botón 🌟
        gira al testigo hacia ella), si la órbita baja
        seguía iluminada por el Sol, si la Vía Láctea o la luz zodiacal podían siquiera verse.
        A partir de febrero de 2021 también nombra los satélites que realmente cruzaron ese cielo con
        brillo suficiente para ser vistos, el más brillante con la hora de su paso en el reloj del
        testigo, y dice cuándo algunos formaban un tren de Starlink; el botón 🛰 lleva el cabezal a
        cada paso por turno, del más brillante al más débil, y gira al testigo hacia él. 🌠 y ☄
        hacen lo mismo con el siguiente meteoro y con el cometa. Cuando el instrumento alcanza más allá
        de la magnitud 9, la línea indica que las estrellas solo se dibujan hasta donde llega el
        catálogo de este proyecto; y un arcoíris solo se menciona si se registró lluvia.
        Que algo de ello explique algo es la conclusión del lector, nunca la afirmación del archivo.</p>
      <p><strong>Aviones</strong>, una pestaña de <strong>Cielo</strong>, dice qué aviones contiene un registro alrededor del testigo. adsb.lol no pide nada. Flightradar24 pide tu propia suscripción y su clave, escrita allí, que se queda en la memoria de la página hasta que la recargas. Cada petición gasta créditos de esa suscripción, normalmente de 400 a 550 y como mucho unos 900: se hace una al elegir su fuente, y otra cuando cambia el lugar o la hora. La línea bajo la clave dice cuántos vuelos se trazaron, en qué radio y a qué coste, o por qué la fuente no respondió. Solo los ocho más cercanos a la mitad de la grabación tienen traza, y hasta dónde puedes remontarte depende de tu plan (30 días para el más barato). La lista da el tipo, la matrícula, la distancia, la dirección, la altura en el cielo y la altitud de cada vuelo en el instante mostrado, del paso más cercano al más lejano: en un cielo claro, un avión mide uno o dos píxeles, o menos, y por eso es ella la que dice quién estaba allí. Elige uno para girar la vista hacia él y rodearlo en la imagen; si aún no está, la grabación va al momento en que está. Elígelo de nuevo para quitar el anillo, que no aparece en ninguna imagen sacada de la escena. Girar la vista no cambia nada en la grabación, y nada de esto se escribe en ella: son candidatos compatibles, nunca una identificación.</p>
    </div>

    <div class="group-doc">
      <h3>Fenómeno</h3>
      <p>El objeto en sí. Óvalo o polígono, color, transparencia, halo, <strong>Brillo</strong> (lo
        deslumbrante que era: una luz que no se puede mirar lava el campo que la rodea, proyecta las
        puntas que produce su apertura y satura en blanco, cosa que ningún halo hace) y
        <strong>Desenfoque</strong> (lo difusos que parecían sus bordes). Varias formas pueden compartir
        una misma línea de tiempo (un aparato, una llama que lo sigue, un segundo objeto), cada una con
        su propio nombre, y agruparse, reordenarse o eliminarse desde el menú contextual del propio
        lienzo.</p>
      <p><strong>Anchura aparente</strong>, <strong>Anchura real</strong> y <strong>Distancia</strong>
        son tres expresiones de una misma relación, que se mantienen acordes: edita una cualquiera y una de
        las otras dos la sigue; la que fija <strong>Mantener</strong> nunca se mueve. Solo el ángulo
        pertenece al registro; la anchura real se deriva, y la distancia es aquella a la que la escena
        dibuja la forma, una hipótesis que probar y no una afirmación. A través de un ojo con 60° sobre
        un lienzo de 360 píxeles, un grado son exactamente 6 píxeles y la Luna llena unos 3; así, un
        objeto de 3,5 m de ancho a 90 m mide 13 píxeles, no los 90 que un autor dibujaría sin ayuda.
        Equivocarse en esto es la causa más común de que una reconstrucción acabe siendo falsa.</p>
      <p>Esa distancia nunca se guarda con el registro, y <strong>Retirar la hipótesis de distancia</strong> la anula. Una forma dibujada dentro de otra visible más grande
        se sitúa a la distancia de esta, justo delante, para que una luz de un aparato siga sobre el
        aparato.</p>
      <p><strong>Frecuencia de muestreo</strong> es la frecuencia con que se lee el puntero durante la
        grabación.</p>
      <p>El selector en lo alto de este grupo, <strong>Relato</strong>, dice cómo se dibuja y se edita el relato: <em>2D · formas</em>, los ángulos que dibujó el testigo, o <em>3D · cuerpos</em>, lo que dijo que eran. Elegir uno abre la parte correspondiente de este grupo, y abrir una parte fija el selector; una lectura de un relato no tiene formas, ni selector. Esas son las <strong>Formas</strong> del grupo: lo que dibujó el testigo. Sus
        <strong>Cuerpos</strong> son lo que el testigo dijo que eran esas formas, en 3D: cada cuerpo
        nombra las formas que representa y el modelo con que se dibuja, una forma integrada, un modelo
        del catálogo o un archivo glTF en una dirección. La dirección puede ser relativa al propio
        archivo del registro, de modo que un <code>sighting.json</code> y el <code>craft.gltf</code>
        situado a su lado funcionan juntos desde cualquier página; su crédito (nombre y licencia) es
        obligatorio antes de que se dibuje.
        <strong>Título de la lectura</strong>, arriba de esta parte, nombra lo que la grabación afirma — «Nave sobre sus patas», «Abril de 2013: una maqueta de un hilo» — y se ofrece siempre: escribir uno crea la lectura antes de que lo haga un cuerpo. <strong>+</strong> añade un cuerpo (y la lectura, si el registro no tiene ninguna):
        representa la forma seleccionada, en su dirección, a la distancia a la que la escena la dibuja
        y tan grande como allí la hace su anchura aparente, en un único fotograma clave en el cabezal de
        reproducción; sobre el suelo a esa distancia cuando la línea de visión entra antes en él; sin
        forma, allí donde mira el testigo. 🎯 gira al testigo hacia el cuerpo. Un registro puede
        contener solo cuerpos: su última forma puede eliminarse. En el recuadro <strong>En</strong>, seguido del instante del cabezal de
        reproducción, la posición del cuerpo (desde el testigo, o en el mundo), su tamaño y su
        actitud se muestran tal como son en ese instante; editar una escribe allí un fotograma clave, y
        así es como un cuerpo recibe su movimiento: mover el cabezal, editar de nuevo. Un fotograma clave
        así no indica nada más, de modo que la luz, la llama y las partes móviles del cuerpo siguen como
        antes. Con esta parte abierta, un cuerpo también puede tomarse en la propia imagen: arrastrarlo
        lo desplaza tanto como gira el puntero (sobre el relieve cuando está en el suelo, a la misma
        distancia cuando vuela), y la rueda sobre él lo acerca o lo aleja. El
        cuerpo mostrado queda enmarcado con tiradores: una esquina lo dimensiona entero, un lado lo
        estira en horizontal, la parte superior o inferior lo eleva, y el vástago de arriba lo gira
        cuando el puntero va a izquierda o derecha, y con Mayús pulsada lo cabecea
        cuando el puntero sube o baja y lo alabea cuando va de lado.
        Todo esto escribe el mismo fotograma clave que los campos, que muestran adónde fue. El
        movimiento de un cuerpo se indica en el archivo, y se muestra aquí. La imagen dibuja los
        cuerpos, con las formas a su lado como contornos para leerlos frente a ellas, sea cual sea el
        grupo abierto, salvo en la parte Formas, donde las formas se dibujan solas y enteras.</p>
      <p>Lo que ocurrió en el cielo durante la grabación, como hechos (un disparo láser, un lanzamiento de cohete), no está en el grupo Fenómeno sino en <strong>Cielo</strong>, junto al estado del cielo (precipitaciones, nubes, viento): no es la lectura del relato, ni el decorado, que dura más que la observación. Su parte <strong>Haces</strong> lista los haces de luz (un láser, un reflector): los puntos de su trayecto (donde sale del emisor, posibles espejos, donde termina), su longitud de onda, potencia, divergencia y cuándo está encendido; su brillo es lo que el aire difunde de él, calculado. Su parte <strong>Reflectores de cielo</strong> lista los reflectores en el suelo (skytracker, skyrose, haces de cielo de un evento): dónde está cada uno y a qué altura, cuántos haces envía, la intensidad y la anchura de cada uno y el color de su luz, y cómo se mueven (inmóviles, en barrido de ida y vuelta, en abanico giratorio, en trébol de skytracker), cuánto se inclinan y con qué cadencia; además de sus haces blancos en el aire, cada uno ilumina la base de las nubes donde las encuentra, una mancha que se mueve con él, que es lo que se ve de lejos. Su parte <strong>Lanzamientos</strong> lista los lanzamientos de cohete, su trayectoria, motor y estela. Su parte <strong>Farolillos</strong>, al lado, es una lectura del relato más que un hecho: farolillos voladores soltados desde el suelo, lo que eran sus luces. Cada suelta indica desde dónde parten (en metros al este y al norte del lugar de la grabación), cuántos, entre qué segundos, cuánto arden y a qué calor, las formas que representan, el viento en el suelo y en altura, la temperatura del aire y sus ráfagas, y el propio farolillo: su luz, su forma (redondo en la base y cuadrado arriba, o en globo con la cima lobulada) y el color de su papel, que tiñe su luz; sus vuelos se calculan, cada farolillo subiendo, derivando y apagándose a su manera. Su parte <strong>Aves</strong> también es una lectura: bandadas de aves tomadas por lo que se vio. Cada bandada indica su especie, cuántas, su disposición (un ave sola, en V, en J, en escalón, en fila, de frente, un grupo suelto, o una bandada que vuela por sí sola), su aleteo y su forma de volar, sus colores y la luz de una ciudad debajo, y los puntos de su trayecto, en una línea de tiempo propia como la de las reentradas; el vuelo de cada ave se calcula a partir de ellos, sus alas batiendo al ritmo de su especie. Su pestaña <strong>Drones</strong> es también una lectura: drones tomados por lo que se vio. Cada uno indica su célula (un cuadricóptero, un «drufo» en forma de platillo rodeado de LED, o un dron de ala fija), cuántos y cómo dispuestos (uno, un grupo suelto, de frente), hacia dónde apunta su morro, el viento contra el que se inclina, si se oye, su color y cada luz de su célula (apagada, su color, su intensidad en candelas, cuántas veces destella por segundo y cuánto dura), y los puntos de su trayecto en una línea de tiempo propia: dos puntos en el mismo sitio son un vuelo estacionario. Su vuelo se calcula a partir de ellos: un multirrotor se detiene donde su trayecto se detiene, arranca y frena con suavidad, y se inclina hacia donde va y contra el viento. Su pestaña <strong>Globos</strong> también es una lectura: globos tomados por lo que se vio. Cada uno indica su tipo (un globo aerostático, un globo de fiesta, de LED o metalizado, redondo, en estrella, en corazón o con forma de personaje, un globo piloto o un globo sonda, un globo estratosférico, presurizado o infrarrojo, un globo solar o cautivo, un globo de broma sobre velas, cuántas encendidas, o sobre una bengala, un globo antigranizo y la altura a la que se enciende su antorcha) y lo que difiere de su tipo (el gas con que se infla, su peso), desde dónde y cuándo se suelta, un solo globo o un grupo (cuántos, en qué intervalo, en qué radio, con qué diferencia de inflado), el viento en el suelo y uno en altura, la temperatura y las ráfagas del aire, la altura que mantiene el piloto de un globo aerostático, el cable de un globo cautivo, la lámpara de un globo piloto, y durante cuánto tiempo se calcula su vuelo. Su vuelo se calcula a partir de ello: sube por lo que su gas o su aire caliente levanta más allá de su peso, se hincha a medida que el aire se enrarece hasta estallar o flotar, y sigue el viento de cada altura. Su pestaña <strong>Dirigibles</strong> también lo es: un dirigible flexible, un Zeppelin NT, un dirigible luminoso, un aeróstato cautivo o un gran dirigible rígido, su viento, sus colores, su letrero encendido o no y su color, la envoltura iluminada de un dirigible luminoso, cada luz de su tipo, y los puntos de su trayecto en una línea de tiempo propia, como los de un dron; un aeróstato cautivo se queda en su primer punto, la proa al viento. Su pestaña <strong>Cometas</strong> también es una lectura: cometas tomadas por lo que se vio. Cada una indica su tipo (de rombo con su cola, delta, de caja, o un Circoflex, anillo de Mylar de unos metros, casi inmóvil y que centellea) y lo que difiere de su tipo (la superficie de su vela, su peso), sus colores, dónde está quien la vuela, cuánto hilo tiene y lo que pesa, cuándo se suelta y se recoge y a qué velocidad, el viento a 10 m y uno más arriba, la temperatura del aire y sus ráfagas a lo largo del viento y de través, sus LED encendidos o no, su brillo y su color, y los farolillos de papel colgados de su hilo, cuántos, a qué distancia, su brillo y su peso. Dónde vuela se calcula de ello: donde su sustentación, su resistencia, su peso y el tirón de su hilo se equilibran en el viento de su altura; zigzaguea en las ráfagas, sube a medida que se suelta su hilo, vuela más baja con farolillos, y se queda en el suelo con viento demasiado flojo. Su pestaña <strong>Reentradas</strong> lista las reentradas atmosféricas, cada una de un tipo elegido en una lista que dice su naturaleza: un meteoro o un bólido, llegado por sí solo, o un satélite, una etapa de cohete o una cápsula, puestos en órbita, de los que solo se nombra el objeto según el catálogo de satélites; una nueva parte de lo que suele ser su tipo (distancia, velocidad, duración, alturas, pedazos), a sustituir por el camino que establecen sus fuentes, o por dónde la vio el testigo (dónde apareció y se apagó, acimut y altura, y cuánto duró), de lo que se deduce su camino. Un módulo puede añadir tipos. Su pestaña <strong>Auroras</strong> lista las auroras de la noche: lo agitado que estaba el campo magnético (el índice planetario Kp, o por encima de 9 el índice Hp del GFZ, sin techo), del que se deducen el borde del óvalo, sus arcos y su brillo, y el rojo de una tormenta, cada uno de los cuales puede indicarse de otro modo (el borde según un satélite, un arco medido), y cuándo está. Su luz se calcula a lo largo de cada línea de visión a través de la alta atmósfera, verde abajo y roja arriba, sus arcos tendidos a lo largo del campo, de modo que se ve como un resplandor sobre el horizonte del lado del polo de lejos, como arcos y cortinas más cerca, y como una corona desde debajo; el ojo adaptado a la noche la ve más gris que una cámara. La casilla <strong>Cielo de las fuentes</strong>, marcada por defecto, pone en el cielo lo que las fuentes saben de esa fecha y ese lugar (los meteoros de las lluvias y los esporádicos, los bólidos que registró una red de cámaras, las reentradas conocidas, los satélites seguidos, la aurora que implica la actividad geomagnética archivada por el GFZ, cuando no se indica ninguna); desmarcada, el cielo solo contiene lo que dice la grabación. Bajo cada reentrada, <strong>En las fuentes</strong> dice lo que hacen de ella los registros, dentro de los errores de un testigo (±6 min, rumbo ±45°, altura sobreestimada, duración ×/÷3): conocida (un bólido de la Global Meteor Network, el objeto que nombra en el catálogo de satélites, una reentrada vista caer cerca de aquí), posible (una reentrada registrada ese día, en algún punto de su órbita), esperada y ausente (un bólido brillante de noche bajo un cielo que la red vigila, un objeto puesto en órbita desde 1957 del que el catálogo no tiene nada), imposible (en órbita antes del 4 de octubre de 1957), o una ausencia que no dice nada (un meteoro débil, un cielo que nadie vigila, una fecha anterior a los registros), y por qué. Un meteoro se dice compatible con una lluvia activa esa noche cuando su camino, prolongado hacia atrás, pasa a menos de 20° de su radiante, nunca con certeza uno de sus meteoros; si no, esporádico, como la mayoría. Un campo vacío muestra, en gris, el valor usado. Se dibujan sea cual sea el grupo abierto.</p>
    </div>

    <div class="group-doc">
      <h3>Sonido</h3>
      <p>La mitad de lo que hace extraños estos relatos es el sonido, y muy a menudo su ausencia. Un
        <strong>tipo</strong> (zumbido, silbido, retumbo, crepitación o ninguno), un
        <strong>Volumen</strong> y un <strong>Tono</strong>, con fotogramas clave en el mismo reloj
        que la forma: un aparato posado en silencio en el suelo y que solo se oye al despegar son dos
        fotogramas clave.</p>
      <p>El sonido se <em>sintetiza</em> a partir de esa descripción, exactamente como la forma se
        dibuja a partir de la suya, sin coste alguno de audio incluido. Un registro que realmente captó
        el sonido puede apuntar en su lugar al archivo de audio. Observa la diferencia entre los dos
        silencios: <em>ninguno</em> significa que el testigo declaró no haber oído nada; la ausencia
        total de pista sonora significa que nadie se lo preguntó.</p>
      <p>La intensidad y el tono se deslizan de un fotograma clave al siguiente; el tipo y el archivo
        de audio cambian en el fotograma clave. Un archivo de audio alojado en otro sitio debe servirse
        a cualquier origen (CORS), y un navegador no reproduce nada hasta que el lector ha hecho clic
        una vez en la página.</p>
    </div>

    <div class="group-doc">
      <h3>Fotos</h3>
      <p>Fotografías del lugar, superpuestas a la escena para poder comparar ambas. <strong>Añadir desde una dirección</strong> toma una imagen servida a cualquier origen (las de los casos de
        rr0.org lo están); <strong>Añadir un archivo</strong> incrusta una de tu disco en el registro,
        con un aviso sobre su peso. Dale un <strong>Nombre</strong>, un <strong>Crédito</strong> y su
        enlace, indica si fue tomada en un instante (<strong>Tomada en</strong>) de la observación y si alguien dibujó encima
        (<strong>Dibujo encima</strong>), y ajusta su <strong>Opacidad</strong> inicial: el lector la
        deslizará después.</p>
      <p>Un <strong>vídeo</strong> se superpone igual y sigue la línea de tiempo: indique dónde <strong>empieza</strong>, qué parte de su archivo y a qué velocidad (la cámara lenta de una emisión). Ajustarlo en el punto de lectura escribe una clave, porque su cámara se mueve; <strong>Quitar el ajuste de este instante</strong> la retira. Su dirección debe permitir que otros sitios lo lean: no una página de YouTube.</p>
      <p>Bajo un vídeo, <strong>Objetos del vídeo</strong> sigue lo que se mueve en él, como hace el mcDonald UAP Toolkit (Haqq-Misra 2026), pero en esta página: no se envía nada. Desplegar la sección abre el análisis sobre el archivo y el tramo del vídeo; <strong>Analizar</strong> lo lee, con el avance indicado sobre el vídeo, que sigue los fotogramas leídos. Cada fotograma se lee tal como se codificó; en cada uno se buscan las pequeñas manchas que destacan de lo que las rodea, más claras o más oscuras según se elija, y que no estaban ahí una décima de segundo antes, y luego se siguen de fotograma en fotograma en una pista por objeto, conservada cuando se ha <strong>visto al menos</strong> el tiempo indicado (5 s por defecto, nunca más que el tramo leído). Para una cámara que mantiene una escena (una torreta sobre una isla, un trípode), <strong>Restar el fondo fijo</strong> quita primero esa escena, mantenida alineada cuando se desliza, para que los puntos débiles que la cruzan destaquen. Para cada objeto da su velocidad a través de la imagen, el latido de su luz y de su tamaño con su espectro (el aleteo de un ave es un pico estrecho), y lo que se sabe de la cámara y de la escena convierte los píxeles en metros: el campo a lo ancho, algo de longitud conocida, distancias supuestas, o la velocidad y la altura de una cámara a bordo de un avión. Cada objeto ocupa una línea de las medidas, ordenables por cualquier columna: cuánto tiempo y en cuántos fotogramas se vio, su velocidad, su luz, su tamaño en pantalla y, una vez conocido el mundo, su tamaño, su distancia y su velocidad en él; su color designa su curva en el espectro, con guiones, puntos y luego guiones y puntos más allá de la octava. El análisis se entrega como una página independiente (<strong>Informe (HTML)</strong>), como sus datos (<strong>Datos (JSON)</strong>) o impreso (<strong>Imprimir / PDF</strong>). <strong>Añadir al testimonio</strong> hace de cada objeto una forma del testimonio, donde apuntan sus píxeles según la alineación del vídeo en cada instante (cada décima de segundo), su tamaño el ángulo que abarcan sus píxeles, su primera dirección y su primer tamaño marcados <em>medidos</em>, con el vídeo nombrado (se puede deshacer). Una lectura se mide entonces allí con el instrumento: una dirección con su error, un tamaño con lo que resuelve en el campo encuadrado, y un tamaño no mayor que eso es solo un límite. Alinea antes el vídeo con la escena y colócalo en el instante que muestra.</p>
      <p>Bajo cada foto o vídeo, <strong>Metadatos del archivo</strong> muestra todo lo que su archivo dice de sí mismo: el aparato y sus ajustes, el programa, las fechas, la posición, las pistas de un vídeo y la regularidad de su cadencia. Primero aparece una advertencia cuando el archivo dice que la imagen fue generada o hecha de partes generadas (un tipo de fuente digital IPTC, un generador de imágenes o vídeos nombrado en un campo, los ajustes de un generador dejados en un PNG); también dice cuándo hay Content Credentials (C2PA), sin comprobar su firma, y cuándo ningún campo nombra un aparato. Nada de esto prueba que una imagen sea auténtica o falsa: cualquiera puede escribir estos campos, y la mayoría de las imágenes que pasaron por una red social los han perdido.</p>
      <p>Mientras este grupo está abierto, el lienzo pertenece a la foto seleccionada, con su marco en
        azul discontinuo: <strong>arrastra</strong> sobre ella para girarla (un arrastre fuera de ella
        sigue girando al testigo), usa la <strong>rueda</strong> para cambiar su campo, o escribe
        <strong>Rumbo</strong>, <strong>Cabeceo</strong>, <strong>Alabeo</strong> y <strong>Campo vertical</strong>, o pulsa <strong>Usar la pose del testigo</strong> para partir de ella. Para
        medir en lugar de calcular a ojo, <strong>Añadir un punto de referencia</strong> prepara dos
        clics: un detalle en la foto y luego el mismo detalle en el render. Dos puntos de referencia
        giran la foto para ajustarla a ellos, tres o más ajustan también su campo; cada uno tiene un
        nombre y un residuo, verde hasta un grado, naranja hasta tres, rojo por encima, y cualquiera de
        sus extremos puede arrastrarse. En un vídeo, un punto de referencia pertenece al fotograma en que se nombró: solo se listan y ajustan los de ese instante, que alinean el vídeo en él. <strong>Adoptar como pose del testigo</strong> escribe
        entonces el rumbo, el cabeceo y el alabeo ajustados en la pose del cabezal de reproducción, como
        una medición, con su procedencia. <strong>Fotos a pie de calle cercanas</strong> pide a
        Panoramax las imágenes tomadas a menos de 300 m del punto del testigo, cada una ya alineada en
        rumbo.</p>
      <p>Bajo una foto, <strong>Buscar reflejos</strong> busca en la foto elegida los reflejos fantasma del objetivo:
        las copias tenues de una luz intensa que devuelve el cristal del objetivo, cada una al otro lado
        del eje del objetivo respecto de su luz, a la misma distancia, sea cual sea su forma: un punto,
        el gran disco pálido de una farola, una fachada iluminada invertida. Cada reflejo encontrado se
        rodea con un círculo sobre la foto, allí donde está sobre la escena (se ve así que la luz de un reflejo
        es una farola del decorado), y se une a su luz con una línea de puntos que pasa por el eje; la frase de
        debajo dice cuántos, y con qué certeza: uno solo y pequeño puede ser casualidad, varios sobre un
        mismo eje, o uno cuya forma entera coincide con la de su luz, difícilmente. El reflejo de una
        luz fuera de la imagen (la Luna justo fuera del encuadre) no puede reconocerse a partir de ella. Cuando ese eje no es el centro de la imagen, la foto fue recortada. <strong>Ocultar reflejos</strong> los quita de la escena, para ver la foto debajo, y <strong>Mostrar reflejos</strong> los vuelve a poner. La
        foto debe poder leerse: un archivo propio siempre puede, una dirección solo si su sitio lo
        permite. La búsqueda, y lo que necesita, solo se cargan si la pide, como todo lo que trata las
        fotos: una grabación que no tiene ninguna no carga nada de ello.</p>
      <p><strong>El mapa del testigo</strong>, insertado en la escena, está dibujado sobre la fotografía del suelo de hoy. Pase el puntero por encima: un menú, junto a sus botones de zoom, lo pone sobre otro mapa cuando hay uno del lugar, las fotografías aéreas del IGN desde 1950 en Francia, los mapas topográficos del USGS en Estados Unidos. El que elija se conserva en la grabación, y su período queda escrito en el mapa: Socorro (1964) se abre así sobre la hoja de 1959, donde está dibujada la pista que tomó el coche patrulla.</p>
      <p><strong>Mapas</strong> añade otros a ese menú, de cualquier servicio que sirva teselas: dé un <strong>nombre</strong>, un <strong>período</strong>, la <strong>dirección de las teselas</strong>, con <code>{z}</code>, <code>{x}</code> e <code>{y}</code> donde van el zoom, la columna y la fila (o <code>{bbox-epsg-3857}</code> para un servicio WMS), y un <strong>crédito</strong>. Marque <strong>Se muestra al abrir el mapa</strong> para que el mapa se abra sobre él. El servicio debe dejar que otros sitios lean sus teselas, y una clave escrita en la dirección puede leerla quien reciba la grabación. Una imagen dada en su lugar, desde su disco o en una dirección, pasa a las imágenes sobre el mapa, para colocarla.</p>
      <p><strong>Imágenes en el mapa</strong> pone una imagen suya sobre el mapa mostrado, sea cual sea: un plano publicado en una revista, un croquis, un mapa escaneado. Dé un archivo, guardado dentro de la grabación, o una dirección; después <strong>Colocar en el mapa</strong> y arrastre la imagen para moverla, su esquina amarilla para dimensionarla y girarla. Su centro, su anchura en el suelo, la dirección de su parte superior y su opacidad también pueden escribirse. Su crédito se lista con los demás. Antes de compartir la grabación, asegúrese de poder publicar la imagen.</p>
      <p><strong>Trazos del investigador (KML, KMZ, GeoJSON)</strong> lee un archivo de Google Earth, o el GeoJSON que escribe cualquier SIG (QGIS, PANs Detector), y añade lo que
        dibuja: líneas de visión, ejes, contornos y marcadores, con sus nombres, colores y alturas. Se
        muestran sobre la escena y en el mapa con su propio color, discontinuos en el mapa, como del
        investigador y no de la reconstrucción: nada se ajusta a ellos, y cada uno se atribuye al archivo
        de donde viene mientras no diga algo mejor. Renombre uno, indique su <strong>fuente</strong> o
        elimínelo; el reproductor ofrece un botón para ocultarlos todos. Los nombres se muestran junto a lo que nombran, en la escena y en el mapa; el mapa se ensancha para encuadrar lo que queda cerca del testigo (una línea que corre hasta el horizonte se deja correr) y cada fuente figura en los créditos. Las trazas GPS (<code>gx:Track</code>) se leen como líneas. Un GeoJSON que anuncia un sistema de coordenadas distinto del WGS 84 se rechaza en vez de leerse como grados: reproyéctalo a EPSG:4326 antes.</p>
      <p>Una foto solo vale desde un punto, así que alinearla registra también <em>desde dónde</em> se
        alineó: la posición del testigo en el cabezal de reproducción. Durante la reproducción se
        desvanece cuando el testigo se aleja de ese punto (visible del todo a menos de 2 m,
        desaparecida más allá de 20 m) y vuelve cuando regresa, en lugar de mostrar una comparación que
        ya no se sostiene.</p>
    </div>

    <div class="group-doc">
      <h3>Archivos</h3>
      <p>Los archivos de los que está hecho el registro, elegidos uno a uno encima de la pestaña: el propio registro, y cada anexo que lleva como instantánea junto a él (relieve, foto del suelo, carreteras, agua, vías férreas, cultivos, aire en altura, foto del mapa; véase <code>snapshots</code> en el formato). El selector nombra cada archivo solo por lo que contiene; dónde está lo indica su campo de archivo: una dirección, que puedes sustituir por un archivo tuyo o por otra dirección. Dar a un anexo la dirección del propio registro lo guarda dentro del registro, cuyo texto se muestra entonces debajo con la sección del anexo resaltada; una dirección donde aún no hay archivo es donde Guardar lo escribirá. Un anexo dice cuándo y de quién se tomó, con <strong>Actualizar</strong> para tomarlo de nuevo, <strong>Guardar</strong> para tener su archivo, y su texto para editar cuando es JSON. El tiempo, el lugar, el cielo nocturno y el decorado también lo son, dentro del registro o en un archivo propio. Se elija lo que se elija, <strong>Guardar</strong> da sus datos. Cada fuente que el editor o la escena consultaría (geocodificador del lugar, atlas del cielo nocturno, relieve, imágenes, carreteras, agua, vías férreas, cultivos, aire en altura, tiempo) se elige en su grupo (Lugar, Entorno, Cielo), un tipo de datos cada vez (<strong>Datos</strong>, luego su fuente), entre el servicio consultado en directo y <strong>Archivo</strong>. <strong>Archivo</strong> lee esos datos de los archivos del registro y remite a su elemento aquí; un archivo aún no tomado se toma en el acto. No se guarda nada sin que lo pidas: una vez llegado el decorado de un lugar, el editor pregunta qué grupos de datos guardar en la observación, cada uno marcado; <strong>Guardar la selección</strong> los toma en el acto, y los demás se vuelven a pedir en cada lectura, para un archivo más ligero que aprovecha las actualizaciones de las fuentes. Los objetos del decorado que dio el levantamiento (edificios, árboles, mobiliario urbano) están entre ellos: dejados en directo, solo se guardan los que modificaste, y los demás se vuelven a pedir al levantamiento en cada lectura; si ya no da uno que la observación nombra, la escena lo indica.</p>
      <p>El registro en sí. <strong>Cargar un archivo de observación</strong> trae un registro existente, <em>desde su disco</em> o, con un clic en estas palabras, <em>desde una dirección</em>, y <strong>Guardar</strong> te entrega el archivo. <strong>Exportar a KML</strong> te entrega en su lugar un archivo de Google Earth con lo que la reconstrucción tiene de cartografiable: dónde estaba el testigo, su recorrido si se desplazó, la dirección declarada para cada fenómeno en cada fotograma clave, dónde sitúa una lectura lo que se habría visto, y los trazados importados, devueltos tal como llegaron. Ábrelo en Google Earth o en QGIS y superponlo a tu propia geometría. Una línea de visión es una dirección y nada más: se traza por cinco kilómetros convencionales que su propia descripción declara como tales — lee su azimut, no su extremo. Las alturas se cuentan desde el suelo del que partió el testigo, lo que el archivo indica. <strong>Exportar a GeoJSON</strong> escribe lo mismo en el formato que lee cualquier SIG: WGS 84 sin miembro <code>crs</code>, como exige la RFC 7946, y cada figura dice a qué grupo pertenece y desde dónde se cuentan sus alturas, pues GeoJSON no tiene palabra para ninguna de las dos cosas. Un punto tras esta pestaña indica que la grabación tiene cambios sin guardar; cargar otro archivo u otra dirección mientras los tenga pide confirmación antes.
        Debajo, el mismo registro como texto JSON, mantenido al día en los dos sentidos: lo que
        cambias en el formulario o en el render aparece en él, y un texto que se analiza pasa a ser
        el registro en cuanto dejas de teclear (el cabezal se queda donde estaba). Un texto que no
        se analiza se señala en su línea y no cambia nada mientras tanto.</p>
      <p>El editor conoce el formato: <kbd>Ctrl</kbd>+<kbd>Espacio</kbd> lista las claves que puede
        llevar un objeto, con lo que el modelo dice de cada una, y las palabras que admite una
        clave. Solo se descarga la primera vez que se abre este grupo, así que no cuesta nada a quien
        no sale del formulario.</p>
      <p><strong>Módulos</strong>, el último elemento del selector, añade lo que otros publican: imágenes, relieve, modelos 3D, una fuente meteorológica, un evento del cielo. Pegue la dirección de un módulo y pulse <strong>Añadir</strong>: sus módulos se quedan en este navegador, pueden desactivarse o quitarse, y guardarse en un archivo para cargarlos en otro lugar. <strong>Citado por esta grabación</strong> dice que la grabación lo necesita. <strong>Comprobar</strong> contrasta un módulo con lo que UFO@home espera de él y dice qué falla y qué no pudo probar, consultando sus servicios con el lugar y la fecha de la grabación; no dice nada de la exactitud de sus datos ni de su seguridad. Vea <a href="/docs/modules/">cómo añadir los suyos</a>.</p>
    </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Señala cualquier cosa y dirá su nombre</h2>
    <p>Pasar el puntero por la escena nombra lo que hay debajo. Una estrella da su nombre, y con <kbd>Alt</kbd> pulsado su
      magnitud y a qué altura estaba: «Venus, mag −4, 8° sobre el horizonte» responde por sí sola a un informe
      de una luz brillante cerca del horizonte, donde un nombre a secas no lo haría. El Sol, la Luna,
      los planetas y cualquier cometa visible aquella noche responden igual, y también todo lo del
      entorno: un edificio, un árbol, otro testigo.</p>
    <p>Lo que oculta el terreno no responde. Una estrella tras una colina es tan imposible de ver como
      una bajo el horizonte, así que no se ofrece ninguna de las dos: una reconstrucción no es una lista
      de lo que hay en el cielo, es lo que podía verse desde donde estaba el testigo.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Reglas que conviene conocer</h2>
    <div class="prose-wide">
      <ul class="plain">
        <li><strong>Un fotograma clave se mantiene, no se funde.</strong> Una forma ausente de un
          fotograma clave posterior sigue como estaba; una cuyo primer fotograma clave está a los cinco
          segundos ya aparece pintada, en ese estado, desde cero. Para que algo deje de verse, ponle un
          fotograma clave con transparencia 1.</li>
        <li><strong>Lo declarado prevalece sobre lo deducido.</strong> «Entró en una nube» lo afirma el
          testigo, nunca lo calcula la geometría: este formato describe una apariencia en un campo de
          visión, no una posición en el espacio, así que nada en él <em>puede</em> saber si una nube se
          interpuso entre ambos.</li>
        <li><strong>En pausa es en pausa.</strong> La lluvia que cae, el centelleo de las estrellas, los
          rayos, los destellos del objetivo, el sonido ambiente: todo se detiene con el reproductor. Una
          reproducción en pausa es un instante de un avistamiento; un tiempo que siguiera corriendo
          encima sería tu propia habitación, no la tarde del testigo.</li>
        <li><strong>Fuera de la vista, nada funciona.</strong> Una escena que se ha dejado atrás, o en
          un panel cerrado, no dibuja ni calcula nada, y una reproducción en curso se pone en pausa.
          Se vuelve a dibujar cuando regresa, y el botón de reproducción reanuda la reproducción.</li>
        <li><strong>Nada se inventa.</strong> Donde no existe registro (antes de 1940 para el tiempo,
          antes de 1957 para los satélites, antes de 2021 para los elementos orbitales), el campo
          sigue siendo editable y la interfaz dice cuál de los dos casos es.</li>
              <li><strong>El texto y la imagen se siguen.</strong> Mientras el grupo Archivos está abierto, poner el cursor en un objeto del decorado o en una forma del texto lo selecciona en la imagen, y seleccionarlo en la imagen selecciona sus líneas en el texto (el grupo sigue abierto: el texto tiene prioridad sobre el panel de lo que pulsas). Las líneas modificadas desde la carga del registro, o desde el último guardado o exportación, llevan una barra azul en el margen y un tinte claro. <kbd>F7</kbd> va a la zona modificada siguiente, <kbd>Mayús</kbd>+<kbd>F7</kbd> a la anterior. Lo que modificas, o deshaces, en el formulario o en la imagen se muestra del mismo modo en el texto, tenga o no el foco. <kbd>Ctrl</kbd>+<kbd>F</kbd> (<kbd>Cmd</kbd>+<kbd>F</kbd>) busca en el texto, y reemplaza.</li>
              <li><strong>Todo se puede deshacer.</strong> <em>Deshacer</em> y <em>Rehacer</em>, arriba a la derecha del editor (en un caso, a la derecha de la cabecera del evento abierto), o <kbd>Ctrl</kbd>+<kbd>Z</kbd> y <kbd>Ctrl</kbd>+<kbd>Mayús</kbd>+<kbd>Z</kbd>, retroceden y avanzan por lo que has cambiado, en cualquier grupo y en el render. El historial es el del editor de texto del grupo Archivos, que se carga la primera vez que tocas algo, y se olvida al cargar otro registro. Eliminar algo (una forma, un elemento del decorado, un momento con nombre), con su papelera o con <kbd>Supr</kbd> o <kbd>Retroceso</kbd>, no pregunta nada: deshacer lo devuelve.</li>
      </ul>
    </div>

  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Lo que te entrega Guardar</h2>
    <div class="prose-wide">
      <p><strong>Guardar</strong> te entrega un archivo JSON. Ese archivo <em>es</em> el registro
        completo: no hay cuenta, ni base de datos, ni copia guardada aquí. Alójalo donde quieras. Lo que
        contiene, campo por campo, está en la página del <a href="/docs/format/">archivo de
        avistamiento</a>.</p>
      <p>Qué hacer después con él tiene sus propias páginas, con ejemplos que puedes ejecutar y copiar:
        <a href="/docs/share/">compartir una observación</a>, que es un enlace que enviar o dos líneas
        de HTML en una página tuya, y <a href="/docs/format/components/">los componentes</a>, si quieres
        elegir cuál carga esa página.</p>
    </div>
  </div>
  </section>
`
  }

  private it(): string {
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">L'editor</p>
    <h1>Registrare un avvistamento.</h1>
    <p class="lede">Tutto ciò che segue funziona davvero. Niente di ciò che fai qui viene inviato da
      nessuna parte: la registrazione esiste nel tuo browser finché non premi
      <strong>Salva</strong>, che ti consegna il caso e le sue osservazioni, file che sono tuoi.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="stage stage-padded">
      <rr0-case-editor id="editor" in-place></rr0-case-editor>
    </div>
    <p class="small">Per aprirlo su una registrazione o un caso esistente: aggiungi <code>?file=</code> e il suo indirizzo completo, che inizi con https:// (<code>?sighting=</code>, il suo vecchio nome, funziona ancora); per esempio
      <a id="sighting-edit" href="/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/edit/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>,
      che si riproduce in <a id="sighting-play" href="/play/?file=https://ufoathome.org/demo-data/observer-socorro.json"><code>/play/?file=https://ufoathome.org/demo-data/observer-socorro.json</code></a>.</p>
    <p class="small player-status is-error" id="file-refused" hidden>Qui si apre solo un indirizzo completo, che inizi con https://.</p>
      </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2 id="case">Un caso, e le sue osservazioni</h2>
    <p>L'indirizzo può essere il <code>case.json</code> di un caso. L'editor mostra allora <strong>il caso</strong> in alto, gli eventi che contiene sotto, e l'evento che vi si apre nell'editor del suo tipo. <code>&amp;track=</code> indica la registrazione su cui si apre.</p>
    <ul class="plain">
      <li><strong>Il caso</strong> dice il suo titolo in alto, con <em>Rapporto</em>, <em>Leggi</em>, <em>Condividi</em> e <em>Salva</em> accanto; in testa ai suoi eventi vengono il suo <em>Titolo</em>, la sua <em>Data</em> (lo stesso selettore, lo stesso qualificatore e lo stesso testo EDTF dell'inizio di un'osservazione) e il suo <em>Identificativo</em>.</li>
      <li>Due schede, ciascuna con il suo pittogramma, come ha l'editor di una registrazione: <strong>Eventi</strong> e <strong>File</strong>. La scheda File mostra <code>case.json</code> come testo, che si può modificare (ciò che si legge come un caso è subito il caso, ciò che non si legge ancora è segnalato e lascia il caso com'era), caricare da un file JSON o da un indirizzo al posto del caso aperto (con una domanda prima se ci sono modifiche non salvate) e salvare. Le sue chiavi sono completate secondo la descrizione propria del caso, <a href="/case.schema.json"><code>case.schema.json</code></a>, generata dal tipo come quella di una registrazione.</li>
      <li><strong>Eventi</strong> è la cronologia del caso: una scheda per ogni cosa che contiene, in ordine di tempo — i resoconti dei testimoni («Osservazione di Q. B.»), le letture che se ne fanno, ciascuna una registrazione a sé, e le interviste («Intervista a Q. B.»). Delle pastiglie sopra l'elenco mostrano o nascondono ciascun tipo, con quanti il caso ne contiene, e il pulsante accanto ad <em>Aggiungi un evento</em> raggruppa le letture sotto l'osservazione che leggono, ripiegate o no (una scelta ricordata, la stessa del lettore di casi). Una scheda apre il suo evento, e ciò che è stato cambiato negli altri viene conservato. Se la larghezza lo consente, l'elenco resta a sinistra accanto all'evento aperto, che vi è evidenziato: la maniglia sul suo bordo ridimensiona la sua colonna (un doppio clic le rende la sua larghezza, che viene ricordata), fino a lasciarne solo i segni degli eventi. Più stretto, l'evento prende il posto dell'elenco, e <em>Caso</em> vi riporta. L'evento aperto dice il suo tipo sopra il titolo, con <em>Annulla</em> e <em>Ripristina</em> alla sua destra. Un resoconto o una lettura si apre nell'editor di una registrazione; un'intervista, che non è una registrazione, in un <code>&lt;rr0-interview-editor&gt;</code>: il suo titolo, i testimoni con cui si è svolta (spuntati tra i testimoni del caso, almeno uno, a volte più), quando, con quale mezzo (di persona, telefono, videochiamata, chat, email, lettera), chi l'ha condotta (uno o più intervistatori) e la sua descrizione. Ha tre gruppi, come l'editor di una registrazione: il <em>Riassunto</em>, che contiene tutto questo; gli <em>Scambi</em>, che leggono l'intervista come un dialogo (chi ha detto cosa; il momento di ciascun turno nel suo suggerimento; un passaggio tolto dal file pubblicato è annerito, con il suo motivo nel suggerimento; un passaggio che racconta un momento dell'osservazione ha un link che mostra l'osservazione in quel momento, e l'osservazione elenca questi passaggi sotto di sé, ciascuno con un link di ritorno); e il <em>File</em>, che contiene la trascrizione dell'intervista con l'indirizzo del suo file, come testo da modificare, da caricare da un file o da un indirizzo e da salvare. Il file contiene tutto ciò che mostra il riassunto, e i due restano uguali, qualunque si modifichi.</li>
      <li>L'<strong>identificativo</strong> di un evento nel caso, con cui una lettura o un'intervista lo designa, non si digita nell'editor. Un evento a cui il caso non ne dà riceve uno: quello che la sua registrazione dà al suo testimone, altrimenti uno ricavato dal suo titolo (<code>osservatore-a-nassau</code>), altrimenti dal cognome del testimone (<code>trent</code>), seguito da <code>-2</code>, <code>-3</code>… se è già preso. Si cambia solo nella scheda <em>File</em>, in <code>case.json</code>, insieme alle letture e alle interviste che lo designano. È fatto di lettere, cifre, trattini e trattini bassi, e nessun altro evento del caso può averlo; una lettura che designa un identificativo che nessun evento ha è segnalata nella scheda Eventi.</li>
      <li><strong>+ Aggiungi un evento</strong> apre, sotto il pulsante, ciò che sarà l'evento: il suo <em>Tipo</em> e ciò che quel tipo chiede. Un'<em>Osservazione</em> è una registrazione, vuota, da un file o da un indirizzo, con il suo testimone e la sua data. Una <em>Lettura</em> chiede di quale osservazione è la <em>Lettura di</em>, il suo titolo e il suo <em>Investigatore</em>; porta la data di oggi, che non si cambia, e il caso la elenca marcata <code>interpretationOf</code>. Vuota, parte come una copia dell'intera scena del resoconto che legge. Un'<em>Intervista</em> si descrive lì stesso: con chi si è svolta (uno dei testimoni del caso), un titolo e chi l'ha condotta; l'indirizzo della sua trascrizione si indica dopo. Esc o un clic accanto la chiude.</li>
      <li>La scheda <strong>Analisi</strong>, accanto agli eventi (con una propria icona nel lettore del caso), raccoglie ciò che riguarda l'intero caso, caricato solo quando la si apre: le letture a confronto, le ipotesi soppesate, ciò che ne fanno gli strumenti dei vostri moduli (un orientamento statistico, per esempio: ogni valore inviato, e da dove viene), e il rapporto. <strong>Rapporto</strong> esporta un rapporto del caso: le indicazioni di ciascun testimone e su cosa si basano, le letture a confronto, i valori supposti, le constatazioni e la sensibilità di ciascuna lettura, e una figura del cielo di ciascun testimone con dove ciascuna lettura colloca il fenomeno. Come pagina autonoma (<em>HTML</em>), stampato o salvato in <em>PDF</em> dal browser, come dati (<em>JSON</em>, con tutti i risultati calcolati) o come tabelle per un foglio di calcolo (<em>CSV</em>, in uno zip). È elaborato dal caso così com'è in corso di modifica.</li>
      <li>La scheda di ciascuna lettura dice la sua <strong>sensibilità</strong>: quante indicazioni del testimone riproduce (solo le direzioni e le dimensioni che la registrazione attribuisce al testimone, giudicate con l'incertezza di un testimone), poi, aperta, di quanto ciascun valore che ha supposto può essere spostato prima che riproduca meno, rispetto all'incertezza di quel valore: <em>margine sufficiente</em> o <em>regolazione fine</em>. Nella scheda <strong>Analisi</strong>, <strong>Letture a confronto</strong> le mette affiancate, raggruppate per ipotesi sui testimoni per cui è letta, con quanti valori ciascuna ha supposto, la migliore per prima (quella che riproduce di più, e più solidamente), o ordinate per la colonna di cui si preme l'intestazione, di nuovo nell'altro senso; il lettore del caso mostra lo stesso. Di notte, un corpo che porta luci è misurato dalla luce che fanno nell'occhio, secondo le dimensioni delle stelle di Tycho Brahe prolungate oltre, una legge contestata che la sensibilità segnala.</li>
      <li><strong>La scheda di una lettura dice con che cosa è stata confrontata</strong>: ciascuna delle sue verifiche con il suo segno (✓ regge, ✗ fallisce, ? non verificabile), e la sua scheda in rosso quando contraddice ciò che è accertato, in arancione quando non è decisa, in verde quando tutte le sue verifiche reggono, senza colore finché nessuno l'ha verificata. Oltre alle verifiche che scrive (<code>findings</code>), l'editor la confronta da sé con il suo resoconto: la sua data e il suo luogo entro ciò che si sa di quelli del resoconto (la <code>range</code> di un valore), e il suo Sole, composto dalla sua data, ora, luogo e rotta, che deve illuminare la scena come la mostra l'immagine (<code>lighting</code>). In una lettura, il selettore della data offre solo quelle date, una data o un luogo inseriti oltre sono riportati entro il margine, un'ora che la luce esclude alla più vicina di quel giorno che consente, e ciò che contraddice ancora il resoconto segna il suo campo in rosso, con il perché. Una lettura che dice come il fenomeno sia finito nell'immagine (<code>mechanism</code>) viene posta nella sua CONFIGURAZIONE PIÙ FAVOREVOLE e misurata così: il granello posto dove resta più vicino al fenomeno per tutto il tempo, la goccia spinta nel senso che meglio lo segue, il riflesso sotto il Sole che il resoconto consente che lo pone più vicino. Lo scarto che resta è una verifica calcolata anziché scritta, ed è quella configurazione che la scena mostra.</li>
      <li><strong>Il lucchetto</strong>, nell'angolo della scheda di un evento, congela l'evento, e l'icona accanto lo clona — solo una registrazione, poiché riascoltare un testimone significa tenere un'altra intervista. Congela una ricostruzione appena un lavoro vi si appoggia SOPRA: un'intervista tenuta per sapere che cosa il testimone ne fa, un'ipotesi messa a confronto con essa. Nulla vi si scrive più né può essere cancellata, una nota sopra il suo editor dice perché (con <em>Scongelare</em>), e la sua scheda porta <em>Congelato</em> con il bordo attenuato. Ciò che l'editor teneva vi è scritto prima, perché il congelamento conservi ciò che è sullo schermo e non ciò che era sul file. <em>Clonare</em> la copia sotto un identificativo proprio e apre la copia, che è quella che si prosegue; l'originale resta com'è, congelato se lo era, che è tutta la ragione di un clone. Il clone di una lettura conserva ciò che legge e di chi è.</li>
      <li>Il <strong>cestino</strong>, nello stesso angolo, toglie quell'evento dal caso, dopo averlo chiesto; il file di una registrazione non viene cancellato. Un'osservazione che una lettura legge ancora non può essere tolta: elimini prima le sue letture. Un caso conserva almeno una registrazione.</li>
      <li><strong>Salva</strong>, in cima al caso, è attivo solo quando c'è qualcosa da salvare. Scrive uno zip del caso e di ogni osservazione accanto; la freccia accanto apre la sua opzione, <em>Salva anche le osservazioni</em>, che, tolta la spunta, scrive solo <code>case.json</code>. Il <em>Salva</em> della scheda File chiede lo stesso.</li>
      <li><strong>Leggi</strong> mostra ciò che si modifica come lo vede un lettore, al posto dell'editor, senza salvare nulla: la matita del lettore riporta all'editor com'era stato lasciato, con la sua cronologia e l'evento aperto.</li>
      <li>Tutto è in un caso, anche una sola osservazione. Una registrazione aperta da sola (un file, un indirizzo) si apre in un caso creato attorno a essa, e un avvio vuoto è un caso con un'osservazione vuota. Una registrazione letta da un indirizzo vi resta, con il proprio nome, e il caso si mette accanto: i suoi indirizzi relativi (un modello, un'immagine) mantengono il loro senso, e <em>Condividi</em> dà quell'indirizzo finché il caso non contiene altro. Non c'è nulla da salvare finché nulla cambia; salvata, la registrazione va con il <code>case.json</code>.</li>
      <li>Un punto ● dopo l'ultima scheda dell'osservazione indica che l'osservazione aperta contiene modifiche non salvate; <em>Salva</em> attivo indica che le contiene il caso. Finché è così, l'editor chiede conferma prima che la pagina venga lasciata o la registrazione sostituita.</li>
    </ul>
    <p>È <code>&lt;rr0-case-editor&gt;</code>, che contiene l'editor di una registrazione e gliela presenta una alla volta.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 id="manual">Tre gesti per una prima registrazione</h2>
    <ol class="steps">
      <li>
        <h3>Dire quando e dove</h3>
        <p>Compila la <strong>Posizione</strong> del testimone e la <strong>Data</strong>. È in quel momento che compare
          il cielo: il Sole, la Luna e la sua fase, i pianeti, le stelle di quella notte; e i dati
          meteorologici di quell'ora vengono recuperati da soli. Cominciare da qui significa disegnare
          sul cielo reale invece che su una tela vuota.</p>
      </li>
      <li>
        <h3>Disegnarlo</h3>
        <p>Apri il gruppo <strong>Fenomeno</strong>. Aggiungi una forma con il <strong>+</strong> del suo elenco: un <em>ovale</em>, un <em>poligono</em> o una forma già pronta (triangolo, disco volante, sigaro, chevron, luce). Poi
          impostane il colore, la trasparenza, l'alone, quanto era abbagliante e quanto apparivano
          sfumati i contorni. Trascina le maniglie sulla tela per dargli le dimensioni; i vertici di
          un poligono si possono aggiungere, spostare ed eliminare uno per uno.</p>
      </li>
      <li>
        <h3>Dargli un movimento</h3>
        <p>Porta la testina di riproduzione a un istante dell'osservazione e metti la forma dove
          si trovava allora: trascinala, dimensionala con le sue maniglie o modifica i suoi campi.
          Ciascuno di questi gesti scrive un <strong>keyframe</strong> in quell'istante. Ripetilo in un
          altro istante e la riproduzione passa dall'uno all'altro interpolando: due o tre bastano spesso
          per una linea retta o una deriva lenta. Per un percorso che due keyframe non traccerebbero,
          premi invece <strong>Registra</strong> e muovi il puntatore sulla tela lungo di esso, poi
          <strong>Ferma</strong>: la riproduzione ripete il gesto sulla durata <em>reale</em>
          dell'osservazione, quindi un avvistamento di cinque minuti dura cinque minuti, non il secondo
          che è durato il trascinamento.</p>
      </li>
    </ol>
    <p class="small">Sotto la barra di riproduzione, una tacca segna ogni fotogramma chiave di ciò che
      il gruppo aperto modifica (le forme selezionate, il testimone, il meteo, il suono; tutti dagli
      altri gruppi), e una tacca ambra più alta ogni momento con un nome. Un clic a pochi pixel da una di
      esse cade esattamente su di essa, la barra la nomina sotto il puntatore, e
      <strong>◂◆</strong> / <strong>◆▸</strong> vanno alla precedente o alla successiva: così si modifica
      un fotogramma chiave esistente invece di crearne uno nuovo a pochi millisecondi di distanza.</p>
    <p class="small">Una fila di etichette sotto il rendering elenca tutto ciò che la registrazione
      afferma davvero, e solo quello. Fai clic su una per andare al campo da cui proviene. Un valore
      fornito da una fonte di dati anziché da te è indicato come tale.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>I dieci gruppi</h2>
    <p class="lede prose-wide">Si apre un solo pannello alla volta, così il rendering resta sullo
      schermo mentre modifichi.</p>
    <p class="prose-wide">I gruppi sono le schede dell'editor (sotto il render in una colonna, su tutta la sua larghezza in due), ciascuna con il suo pittogramma, sottolineate nel colore del loro stato:
      verde quando il gruppo è completo, arancione finché vi resta qualcosa a cui rispondere, rosso quando qualcosa vi è sbagliato. Se la
      larghezza lo consente (lo schermo di un computer), l'editor ha due colonne: a sinistra, i titoli delle sottosezioni del gruppo aperto,
      ciascuno con il suo pittogramma; a destra, il render e, sotto, la sottosezione scelta a sinistra, da sola. Un gruppo in parti (Cielo,
      Fenomeno) vi elenca invece le sue parti. La maniglia sul bordo di quella colonna la ridimensiona (un doppio clic le rende la sua
      larghezza, che viene ricordata), fino a lasciarne solo i pittogrammi. Più stretto, ogni sottosezione è mostrata ripiegata sul suo
      titolo, che la apre, e un campo a cui si viene mandati apre la propria. Le impostazioni meno usate di una sottosezione aspettano alla
      fine, sotto <em>Altre impostazioni</em>.</p>

    <div class="group-docs">
      <div class="group-doc">
      <h3>Riepilogo</h3>
      <p>Indica di cosa tratta questa registrazione:
        un <strong>ID</strong>, una <strong>Descrizione</strong>, delle <strong>Etichette</strong>. L'ID è quello
        proprio di questo resoconto, il giorno e poi chi ha visto (<code>1964-04-24-ZamoraLonnie</code>);
        una registrazione non nomina il suo caso, è <a href="/docs/format/#several-observers-the-case">il
        caso</a> a nominare i suoi resoconti e a dare a una pagina il suo selettore di testimone.</p>
      <p><strong>Momenti</strong> dà un nome all'istante della testina di riproduzione (A, B, C…, come
        fanno gli schizzi dei casi), con una frase su ciò che accade in quel momento. Sceglierne uno
        nell'elenco porta lì; <strong>🎯</strong> torna a quello mostrato, cosa che l'elenco non può fare
        una volta che la riproduzione l'ha superato.</p>
    </div>

    <div class="group-doc">
      <h3>Testimone</h3>
      <p>Chi ha fornito il resoconto e, altrettanto importante, <strong>attraverso che cosa ha
        osservato</strong>. Un occhio non è un obiettivo: la visione a occhio nudo trasforma un angolo in
        un angolo, una fotocamera lo trasforma in <code>f·tan θ</code>, e i due disegnano inquadrature
        davvero diverse. Scegli una fotocamera e diventano disponibili la sua <strong>Lunghezza focale</strong>, l'<strong>Apertura</strong>, l'<strong>Esposizione</strong> e il campo
        <strong>Messa a fuoco a</strong>, ciascuno disattivato dove l'apparecchio lo fissava,
        perché il proprietario di una compatta a fuoco fisso non aveva nulla da scegliere. Gli strumenti
        estranei alla data dell'osservazione sono esclusi dall'elenco, tranne quello che la
        registrazione nomina già, che viene mantenuto e segnalato. Un apparecchio che registra prende anche la sua <strong>sensibilità</strong> (ISO): vuota, un telefono la regola da sé; indicata, è regolata a mano, come nella sua modalità manuale. E la <strong>misurazione della luce</strong> di un telefono dice come ha letto la luce: la media di tutta l'immagine (telefoni vecchi, videocamere), che brucia in bianco una luce viva in un'immagine scura, o proteggendo le alte luci (telefoni recenti, predefinita), che mantiene arancione una lanterna a venti metri e scurisce il resto della notte.</p>
      <p><strong>Pellicola</strong>: per un apparecchio che ne usa una, l'elenco propone quelle del suo formato, con quelle non in vendita nell'anno della registrazione in grigio e le loro date. Una pellicola dà la sensibilità e la risposta alla luce, bianco e nero compreso. L'elenco contiene solo ciò che una fonte data: una pellicola assente è una pellicola che nessuno ha ancora cercato. <strong>Cinepresa 35 mm, vista in televisione</strong> aggiunge ciò che aggiunge una tale copia: contrasto, sfocatura, polvere, tremolio e grana.</p>
      <p>L'inquadratura di una fotocamera è inscritta nell'elemento con le sue proporzioni, bande nere
        comprese, e il suo campo diventa quello predefinito; l'occhio, o una fotocamera di modello
        sconosciuto, è disegnato in 16:9 con un campo verticale di 60°. Cambiare strumento riproietta le
        forme: mantengono i loro angoli, quindi si spostano oltre a cambiare dimensione. L'esposizione
        resta entro ciò che l'apparecchio consentiva (da 1/1000 a 8 s per una fotocamera sconosciuta,
        10 s per un telefono); solo le reflex 35 mm hanno la posa B, fino a un'ora. Una posa lunga viene
        disegnata subito come la mostrava il mirino, poi si riempie fino a diventare la fotografia man
        mano che la scena si assesta.</p>
      <p>Il <strong>Rollio</strong> sta qui e non con il luogo, perché dice come era
        <em>tenuto</em> l'apparecchio (una fotocamera storta, una testa inclinata), non dove si trovava
        il testimone.</p>
      <p>Un apparecchio che registra un'immagine vi aggiunge i <strong>riflessi del suo obiettivo</strong> su ogni luce: copie più deboli e
        sfocate sulla retta che passa per il centro dell'immagine, simmetriche rispetto a esso per il riflesso principale di un telefono.
        Sotto lo strumento, <strong>Attraverso</strong> dice cosa c'era davanti all'obiettivo (un filtro, una finestra, un parabrezza, ognuno
        con un riflesso o un doppio di ogni luce), e <strong>Gocce sul vetro</strong>, <strong>Condensa</strong> e <strong>Sporco</strong>
        (da 0 a 1) cosa c'era su quel vetro, ognuno con un alone attorno a ogni luce. Vuote, le gocce seguono la pioggia o la neve del meteo,
        salvo se è spuntato <strong>Al riparo dalla pioggia</strong>. Indicare un riflesso nell'immagine nomina la luce da cui viene e
        traccia il percorso fino a essa; tenendo premuto Alt, una goccia sul vetro nomina se stessa invece di ciò che c'è dietro.</p>
      <p>Un apparecchio <strong>termico</strong>, la <strong>Torretta termica aviotrasportata</strong> (la torretta di sensori di un drone o di un aereo, come la mostrano i video PURSUE), registra la temperatura delle cose anziché la loro luce, e l'immagine è disegnata da un passaggio proprio, caricato solo per esso. La sua sensibilità, la pellicola e la misurazione della luce sono nascoste: <strong>Guadagno</strong> e <strong>Polarità</strong> ne prendono il posto, ciascuno quello dell'apparecchio se lasciato così. Il guadagno è <em>automatico (lineare)</em>, una retta per la media dell'immagine che la segue, <em>equalizzato (plateau)</em>, che mostra pochi kelvin all'interno del suolo bene quanto il salto verso il cielo, o <em>manuale</em>, con un <strong>Livello</strong> (la temperatura a grigio medio, quella dell'aria in superficie se vuoto) e un <strong>Intervallo</strong> (i kelvin dal nero al bianco, 20 se vuoto). <em>Bianco caldo</em> mostra più chiaro ciò che è più caldo, <em>nero caldo</em> ciò che è più freddo. La scena è disegnata alle temperature dell'aria e del mare del meteo (<code>temperatureC</code>, <code>seaSurfaceTemperatureC</code>), con il Sole che scalda ciò che gli sta di fronte; un'immagine termica non ha riflessi fantasma né ombre.</p>
    </div>

    <div class="group-doc">
      <h3 id="location">Posizione del testimone</h3>
      <p>Non c'è una scheda Luogo: un testimone che si sposta non ha un solo luogo. Dove si trovava un testimone è la sezione <strong>Posizione</strong>
        della scheda <strong>Testimone</strong>, per il testimone scelto nel suo elenco, quello di questo resoconto o un altro della scena.</p>
      <p>Un resoconto nomina un luogo, non fornisce coordinate. Quindi scrivi il nome e premi
        <strong>Localizza</strong>: latitudine e longitudine vengono compilate dal geocodificatore di
        OpenStreetMap, tutti i candidati restano in elenco, e sceglierne un altro sposta il testimone.
        Ciò che viene salvato è il nome <em>completo</em> che è stato risolto, così che un lettore
        successivo arrivi nello stesso punto. Sposta una coordinata a mano e un nome venuto da una
        ricerca viene ricavato di nuovo, o cancellato: un nome che descrivesse un posto in cui
        l'avvistamento non si trova più sarebbe una dichiarazione falsa messa per iscritto. Un nome che
        hai scritto tu viene mantenuto così com'è e mai sostituito, anche quando nessuna ricerca lo
        trova.</p>
      <p>L'<strong>Orientamento</strong> è la direzione verso cui si guarda, l'<strong>Inclinazione</strong>
        quanto in alto o in basso, e l'<strong>Altitudine</strong> è sul livello del mare, con l'altezza
        del terreno in quel punto come minimo: un testimone sulle Alpi non sta a 0 m. Le fonti del
        rilievo e delle immagini si scelgono dietro l'ingranaggio della scheda <strong>Ambiente</strong>, che disegna ciò che danno;
        il cielo notturno è nella scheda <strong>Cielo</strong>, e ciò che si sente intorno in <strong>Ambiente</strong>.</p>
      <p>Posizione, direzione e inclinazione vengono scritte alla testina di riproduzione, come un
        fotogramma chiave della traccia del testimone: impostale in un altro momento e
        il testimone si sposta o si gira tra i due.</p>
      <p>La <strong>mappa</strong> sopra il rendering fa lo stesso per la posizione: fai clic sul
        terreno e il testimone si mette lì alla testina di riproduzione, esattamente come se entrambe le
        coordinate fossero state digitate. La rotellina zooma attorno al puntatore, un trascinamento
        sposta il terreno, e <strong>+</strong>, <strong>−</strong> e <strong>⤢</strong> (di nuovo
        all'intero percorso) ci sono per chi non ha né l'una né l'altro.</p>
    </div>

    <div class="group-doc">
      <h3>Data</h3>
      <p>Un inizio, una fine, una durata e un <strong>Fuso orario</strong>, che è la regola e non il
        numero. Scegli il fuso del testimone e lo scarto viene ricavato dalle regole di quel fuso
        <em>alla data dell'osservazione</em>: Valensole nel luglio 1965 dà UTC+1, non l'UTC+2 di oggi,
        perché la Francia ha reintrodotto l'ora legale solo nel 1976.</p>
      <p>Il fuso viene compilato a partire dalle coordinate, e non sostituisce mai quello che hai
        scelto tu. I confini dei fusi sono approssimativi (Montgomery, in Alabama, ricade in
        America/Chicago, che nel 1948 aveva l'ora legale quando l'Alabama non l'aveva), quindi i due sono una cosa sola detta nei due sensi, tenuta in fase: scelga un fuso e lo scarto lo segue; digiti uno scarto e viene scelto un fuso che lo indica quel giorno (quello del luogo quando va bene). L'unica altra scelta è <em>sconosciuto</em>, che non ha scarto, e un numero che nessun fuso indica quel giorno viene rifiutato. Uno scarto che nessun
        orologio a quella longitudine avrebbe potuto tenere viene segnalato, con l'ora solare del
        meridiano nel suo suggerimento. Modificare una delle due date elimina una durata esplicita non
        appena le due date danno da sole una durata esatta.</p>
      <p>Ogni data è o <strong>precisa</strong> — un selettore, per un istante completo esatto — o detta in <strong>EDTF</strong>, un testo, per tutto ciò che un selettore non sa esprimere: un anno da solo, un mese, un'ora senza data, o qualsiasi data in dubbio, che termina con <code>?</code> (incerto), <code>~</code> (approssimativo) o <code>%</code> (entrambi). Il pulsante accanto dice quale è e passa dall'una all'altra, mettendo il cursore nel campo, come un clic sull'etichetta della data. Passare sul testo mostra, nel suo suggerimento, ciò che è stato capito («→ luglio 1965 — incerto»), e un <strong>(?)</strong> nel campo elenca la sintassi. La maggior parte degli archivi ha bisogno di EDTF: su 241 casi di rr0.org, il 43 % indica solo un anno e appena il 17 % una data con un'ora. La data di un caso è lo stesso campo. La <strong>durata</strong> si dice allo stesso modo: precisa, un numero di secondi, o come è stata enunciata — una durata ISO 8601 con un dubbio o un intervallo (<code>PT10M~</code>, <code>PT5M/PT10M</code>) — e, tra parentesi dopo, l'unica durata a cui è riprodotta la simulazione.
    </div>

    <div class="group-doc">
      <h3>Ambiente</h3>
      <p>Ciò che c'era intorno al testimone, a una distanza reale verso est e verso nord: edifici con
        i loro piani e le loro finestre, alberi, lampioni, veicoli, aeromobili e <strong>altri
        testimoni</strong>. È l'unica cosa che possa dare un numero a una distanza: se l'oggetto è
        passato <em>dietro</em> quell'hangar era almeno così lontano, se <em>davanti</em> a
        quell'albero, al massimo. Ogni incrocio restringe da un lato la larghezza reale dell'oggetto per
        tutta la registrazione; il risultato compare sotto la dimensione apparente, e dice «sconosciuta»
        quando nulla attraversa la sua linea di vista, che è la risposta onesta per la maggior parte
        degli avvistamenti.</p>
      <p><strong>La scenografia arriva da sola, dove un luogo è stato rilevato.</strong> Quando date un luogo alla registrazione (per nome, per coordinate o spostando il testimone), l'editor chiede al rilievo che lo copre cosa si trova nel raggio di cento metri, e mette ogni albero, edificio, ponte e campata di linea elettrica nell'elenco, al suo posto, con la sua altezza e larghezza misurate: in Francia, il LiDAR HD dell'IGN (una scansione aerea di tutto il paese) per alberi ed edifici, e la sua carta per ponti e linee aeree, con la loro tensione. Niente da premere. Una riga sotto l'elenco dice quanti ne sono stati trovati, e una scelta accanto dice da quale rilievo viene: <em>IGN LiDAR HD + BD TOPO</em> (di default, quello che ne sa di più), il solo laser, la sola carta, o <em>File</em>, che conserva la scenografia che dice la registrazione e non chiede più alcun rilievo, anche quando il testimone si sposta (la scelta è della registrazione, e rimanda al suo elemento della scheda File), o <em>Nessuno</em>, che lascia la scenografia a voi e toglie ciò che un rilievo aveva portato (Annulla lo rimette; ciò che avete collocato resta; il browser ricorda la scelta: chiedere invia il luogo a quel servizio). Scegliere un altro rilievo lo interroga subito sul luogo in cui si trova la registrazione, e sostituisce ciò che il primo aveva portato. Altrove, e dove nessun rilievo copre il luogo, non si chiede nulla e non si dice nulla.
        Ciò che si prende è del giorno del rilievo, che non è quello della registrazione: teneteli, spostateli, ridimensionateli o eliminateli, come qualsiasi altra cosa. Di ogni tipo non porta nulla dove ne avete collocato voi (ciò che avete collocato resta), e mai aggiunto a una registrazione che è solo caricata. Spostare il testimone in un altro luogo sostituisce ciò che un rilievo aveva portato per il primo, e nient'altro.</p>
      <p>Il rilievo <strong>nomina</strong> anche ciò di cui conosce il nome. Un edificio prende il nome della zona che la carta gli dà (<em>Mairie de Saint-Lô</em>, un ufficio postale, un campanile), numerandosi le parti di uno; un ponte è nominato dalla strada che porta (<em>Ponte (Rue de Carentan)</em>), una campata di linea dalla sua tensione; gli altri sono numerati come tutto ciò che aggiungete. In Francia le <strong>strade</strong> della scena vengono dalla stessa carta, con i loro nomi, invece che da OpenStreetMap, che troppo spesso non rispondeva. Gli edifici, come gli alberi, poggiano sul suolo più basso sotto di loro, perché sono costruiti nel pendio; e una campata di linea tocca il suolo ai suoi due pali.</p>
      <p>Il <strong>raggio</strong> accanto alla scelta dice fino a dove intorno al testimone si interroga il rilievo, da 20 m a 3 km (100 m per impostazione predefinita, e il browser lo ricorda): un raggio più ampio porta gli edifici, i ponti e le linee più lontani, presi dalla carta. Il laser, che dà gli alberi, si interroga solo entro 150 m. Fuori dalla Francia, dove il laser non ha volato, gli edifici vengono da OpenStreetMap (tutto ciò che i suoi volontari hanno scritto di un edificio è disegnato: altezza, tetto, colori; il resto è un edificio ordinario), senza alberi; la si sceglie nell'elenco dei rilievi per averla ovunque.</p>
      <p>I <strong>lampioni, semafori, attraversamenti pedonali e segnali</strong> arrivano con ogni rilievo, da OpenStreetMap; a Parigi i lampioni vengono dall'inventario della città stessa (Paris Data), ogni lampada al suo posto con il colore e il flusso della sua luce, l'arancione di una lampada al sodio come il bianco di un LED. OpenStreetMap è spesso lento o fuori servizio: la riga sotto il rilievo dice allora che l'illuminazione è attesa, e la pianta quando arriva, senza che dobbiate fare nulla (un passo della cronologia), oppure dice che non è disponibile per ora, con un pulsante <strong>Riprova</strong>.</p>
      <p>Mentre la scenografia viene cercata, un <strong>indicatore di caricamento</strong> copre l'immagine; scegliere «Nessuno» nell'elenco dei rilievi interrompe l'attesa (ciò che il rilievo risponde dopo viene scartato). Ciò che è stato preso è <strong>datato</strong>: la riga di stato dà il giorno del volo del laser, della foto aerea e dell'ultima edizione della carta, e ogni oggetto conserva il giorno più recente da cui è tratto (<code>surveyedOn</code>). Quando quel giorno è <strong>successivo all'osservazione</strong>, un avviso lo dice, e continua a dirlo se la data dell'osservazione viene poi cambiata: la scenografia è allora un riferimento, non ciò che c'era.</p>
      <p>Si legge anche il <strong>tetto</strong> di un edificio: dal laser, un tetto a due o quattro falde (e in che verso corre il colmo) o piano, con l'edificio che arriva allora fino al colmo; dalla foto aerea, il suo colore (coppi, ardesia, zinco), preso senza il verde degli alberi che lo coprono. Un tetto che il rilievo non sa leggere resta una semplice scatola, non una supposizione.</p>
      <p>I <strong>muri</strong> si disegnano come muri: il colore del materiale che la carta enuncia per essi (pietra, mattone, calcestruzzo, blocco, legno; un intonaco chiaro, un po' diverso da una casa all'altra, dove non ne enuncia, cioè due edifici su cinque), con finestre a ogni piano e una porta al piano terra della faccia frontale. Sono le finestre tipiche di una facciata, non quelle di quella casa, e alcune sono accese quando il Sole è ben sotto l'orizzonte: circa la metà la sera, quasi nessuna dalle tre alle cinque di notte, qualcuna in più all'alba, secondo l'ora dell'orologio (sempre le stesse finestre, quindi quelle accese alle tre lo sono anche alle ventuno). Le ore seguono l'indagine sull'uso del tempo dell'INSEE (2009-2010: metà delle coppie dorme alle 22:40 e metà è alzata alle 7:00, nove su dieci dormono dall'1:00 alle 6:00); la curva tra quei punti, i due su cento sempre svegli e la metà delle finestre accese quando tutti sono svegli sono ipotesi. Tutto ciò che riguarda i muri e il tetto (il loro colore, muri lisci, la forma del tetto, la sua altezza e il suo colmo) si può poi modificare nelle proprietà dell'edificio, come qualsiasi altra scenografia.</p>
      <p><strong>Fai clic su un oggetto nell'immagine per selezionarlo:</strong> il gruppo Ambiente si apre su di esso, incorniciato, pronto per essere spostato, ridimensionato o ruotato. Tieni premuto <kbd>Maiusc</kbd>, <kbd>Ctrl</kbd>, <kbd>Alt</kbd> o <kbd>Cmd</kbd> mentre premi e a ruotare è la vista, come sul terreno nudo: il modo per ruotarla da sopra un bosco, dove ogni pressione cade su un albero. Ruotare la vista fissa la posa della fotocamera all'istante mostrato; tieni premuto <kbd>Alt</kbd> mentre ruota e quella chiave fissa la vista di questo solo istante: la rotazione della fotocamera verso di essa e da essa resta fuori dall'immagine, che la posa di una cinepresa altrimenti renderebbe mossa. Una didascalia sulla scena lo dice mentre la vista ruota, e ciò che il trascinamento cambia vi è mostrato man mano: l'orientamento in gradi, con i punti cardinali sull'orizzonte, e l'orizzonte con l'inclinazione. Passare il puntatore sulla scena non mostra né l'uno né l'altro.</p>
      <p><strong>Più testimoni, e i loro punti di vista.</strong> Un testimone posizionato qui può
        portare l'URL della sua <em>propria</em> registrazione, e un clic destro su di lui nella scena
        propone di vederla: questo carica il suo resoconto e ti mette dove si trovava lui, guardando
        dove guardava lui. Due persone a cento metri l'una dall'altra non hanno visto la stessa cosa, e
        poter passare dall'una all'altra è ciò che trasforma un'affermazione in qualcosa da verificare.
        Il pulsante <strong>🎯</strong> fa la versione ridotta della stessa cosa: gira il testimone
        corrente verso ciò che è selezionato.</p>
      <p>Pubblicate insieme, quelle registrazioni diventano il selettore di testimone che riceve un
        lettore: vedere <a href="/docs/format/#several-observers-the-case">il caso</a> che le elenca.</p>
      <p>Oltre a posizione e dimensione, un oggetto ha le <strong>proprietà del suo tipo</strong>, disegnate secondo ciò che il tipo dice di lasciar regolare: piani, muri e tetto per un edificio, e il suo <strong>Interno</strong>: la finestra dove si trova il testimone (facciata, piano e campata, e verso dove guarda), e lo stato di ogni finestra, scelta con un clic su di essa nella scena o designata per facciata, piano e campata (aperta, persiane, tende, lampada accesa o spenta qualunque sia l'ora, intensità e tonalità della sua luce); i finestrini di un'auto, il cui parabrezza e lunotto non si aprono mai; la luce, l'impalcato e il parapetto di un ponte; i pali e il filo di una linea aerea. Un campo vuoto non dice nulla e mostra, in grigio, il valore usato dalla scena. Un modello porta i propri colori: il <strong>Colore</strong> unico è offerto solo per le forme di base; un modello può offrire invece il colore di una sua parte — il costume di una figura, le foglie di un albero — o un interruttore di una sua parte — il carrello retratto di un aereo di linea — e ogni altra impostazione propria, che compaiono qui allo stesso modo.</p>
      <p>Anche il decoro può <strong>muoversi</strong> (un aereo che attraversa il cielo, un'auto che
        passa) e portare <strong>luci</strong> con frequenze di lampeggio reali e regolamentari: luci
        anticollisione da 40 a 100 al minuto, luci di emergenza da 60 a 120. In una posa lunga quella
        frequenza viene disegnata: le lampade fisse lasciano linee, quelle lampeggianti punti a
        intervalli regolari, ed è esattamente così che la fotografia di un aereo di linea si distingue
        da quella di qualcosa che non lampeggia.</p>
      <p>Le <strong>serie di luci già pronte</strong> offerte per un oggetto sono quelle che si addicono al modello con cui è disegnato, in scala con la macchina: a un aereo di linea non si offrono quelle di un elicottero, un'auto della polizia riceve i suoi lampeggianti. Il modello dice anche che rumore fa un aeromobile in volo (un A350 si sente come un grosso aereo, il sostituto di qualcosa il cui rumore nessuno ha riferito è silenzioso) e dà il suo motore a un veicolo.</p>
      <p>Le <strong>luci di un veicolo</strong> sono una regolazione e non un interruttore, perché non tutti le accendono, né come si dovrebbe: <strong>spente</strong>, <strong>luci di posizione</strong> (che mostrano il veicolo e non illuminano nulla), <strong>anabbaglianti</strong>, <strong>abbaglianti</strong> (lontani, stretti, accecanti) o <strong>fendinebbia</strong> (bassi e larghi). Si sceglie nel gruppo <em>Stato</em> dell'oggetto, nell'istante in cui si vuole che cambi: è scritto come un fotogramma chiave, come l'interruttore delle lampade, e vale fino al successivo. Un fascio illumina davvero la strada, i bordi, gli alberi e i muri davanti al veicolo. <strong>Auto</strong> accende da solo gli anabbaglianti dal crepuscolo, come fa un conducente. Mettete il testimone in un veicolo o in un aeromobile ed è quello su cui viaggia: lo sente dall'interno e il suo fascio illumina la strada davanti a lui; senza un tragitto proprio, va dove va lui.</p>
    </div>

    <div class="group-doc">
      <h3>Cielo</h3>
      <p>L'unico gruppo che non è resoconto. Il meteo è un fatto misurabile in un luogo a un istante, e
        i gruppi Luogo e Data indicano già entrambi; per questo viene ricavato da ERA5, la rianalisi
        dell'ECMWF, e mostrato <em>in sola lettura</em> sopra una riga che nomina il set di dati e
        l'istante UTC esatto descritto. Un fuso orario sbagliato si vede lì prima di vedersi nel
        cielo.</p>
      <p>Scegliere <strong>File</strong> invece di <strong>Open-Meteo</strong> (in <strong>Fonti dei dati</strong>, dietro l'ingranaggio in alto a destra del gruppo, <strong>Meteo</strong>, nel gruppo <strong>Cielo</strong>) legge il meteo dal file della registrazione (dentro di essa, o in un file accanto: vedi la scheda File) e non lo chiede più a nessuno: i valori restano quelli che erano, con il rilevamento da cui vengono, e i campi diventano modificabili; modificato, il meteo diventa quello del testimone e il rilevamento non è più nominato. Una registrazione che nomina una fonte viene riprodotta esattamente come è stata composta e mai più consultata, così un caso pubblicato si legge identico anche offline.</p>
      <p>Una consultazione scrive un fotogramma chiave meteorologico all'inizio, a ogni ora esatta e alla
        fine della registrazione, ciascuno dove si trova il testimone in quel momento; la traccia viene
        ridisposta quando la durata della registrazione cambia.</p>
      <p>Il gruppo ha parti proprie, schede sottolineate con un pittogramma ciascuna (nella colonna di sinistra quando l'editor ne ha due), con una sola aperta alla volta come i gruppi stessi. Le prime tre sono
        <strong>Precipitazioni</strong> (il loro tipo e la loro intensità, e la casella
        <strong>Temporale</strong>, che è dove un codice meteorologico segnala un temporale, accanto
        alla pioggia e alla grandine, e che accende i fulmini e il tuono con il loro ritardo reale),
        <strong>Nuvole</strong>, e <strong>Vento</strong>, la direzione verso cui soffia e la sua
        velocità, che è ciò che trasporta ogni nuvola che non ha un vento proprio.</p>
      <p>Le nuvole sono la parte <strong>Nuvole</strong> di questo gruppo. Un cielo ricavato arriva
        come tre strati, le fasce bassa, media e alta dei dati; un cielo descritto dal testimone ne
        ha quanti lui ne ha visti. Ogni numero del pannello viene scritto nella registrazione non appena
        è valido, e la prima modifica mette in pausa la riproduzione, così nulla viene salvato con la
        testina in movimento.</p>
      <p><strong>Ambito delle modifiche</strong> decide a cosa si riferisce una modifica. <em>Istante corrente</em> scrive un fotogramma chiave meteorologico alla testina di riproduzione, o aggiorna
        quello che c'è già: è così che un cielo cambia durante l'osservazione (impostare lo strato
        all'inizio, spostarsi, impostarlo di nuovo). <em>Tutta l’osservazione</em> applica l'unica
        proprietà che cambi a tutti i fotogrammi chiave esistenti, lasciando le altre come erano, che
        è ciò che serve per «erano cumuli, non strati».</p>
      <p><strong>Strato</strong> li elenca per rango, tipo e base. <strong>Aggiungi strato</strong>
        mette uno strato di cumuli a metà copertura a 1 500 m da rimodellare; <strong>Elimina strato</strong> rimuove quello selezionato. Uno strato mantiene la sua identità da un fotogramma
        chiave all'altro, quindi aggiungerne uno a 40 secondi lo fa comparire in dissolvenza dal
        fotogramma chiave precedente invece che di colpo.</p>
      <p>Poi i campi propri dello strato: <strong>Tipo di nuvola</strong> (cumulo, strato,
        stratocumulo, cirro, sconosciuto; dà forma alle sommità, e un cirro è lo strato che produce gli
        aloni), <strong>Base</strong> e <strong>Spessore</strong> in metri sopra il terreno di
        riferimento, <strong>Copertura</strong> come percentuale di cielo realmente coperta,
        <strong>Dimensione delle nuvole</strong> come larghezza di una nuvola in metri (indipendente
        dalla copertura, così la stessa percentuale può essere molte nuvole piccole o poche grandi),
        <strong>Densità</strong> (da 0, trasparente, a 2) e <strong>Oscurità</strong> (da 0, bianca, a
        1). <strong>Direzione del vento dello strato</strong> e <strong>Velocità del vento dello strato</strong> servono per
        uno strato che si muove diversamente dal vento al suolo, come di solito fa quello alto; lasciate
        vuote indicano il vento generale. <strong>Seme del motivo</strong> sceglie un'altra
        disposizione degli stessi numeri, quando quella disegnata mette una nuvola dove il resoconto dice
        che non ce n'erano.</p>
      <p><strong>Nuvole singole</strong> serve per quella che il resoconto colloca: quella dietro cui è
        passato il fenomeno, quella che era lì e da nessun'altra parte. <strong>Aggiungi nuvola singola</strong> ne mette una nello strato, davanti a dove stai guardando, alla base dello
        strato. È disegnata come una delle nuvole dello strato (la stessa texture, gli stessi bordi) e si
        distingue dalle vicine solo perché sta esattamente dove dici tu, anche con la copertura dello
        strato allo 0 %. <strong>Punta la nuvola</strong> gira il testimone verso di essa.
        <strong>Elimina nuvola</strong> la rimuove.</p>
      <p>Spunta <strong>Seleziona e trascina le nuvole nel cielo</strong> e l'immagine stessa diventa
        il comando: fai clic su una nuvola per selezionarla, trascinala per spostarla (nel piano che
        ti sta di fronte, così mantiene la sua distanza mentre la sua direzione e la sua altitudine
        seguono il puntatore, e non scende mai sotto il suolo). Togli la spunta e i clic tornano al
        lettore. I campi numerici fanno il resto, e lo fanno con esattezza: <strong>Posizione est</strong> e <strong>Posizione nord</strong> in metri dal punto di partenza del testimone, la sua
        <strong>Base della nuvola</strong>, il suo <strong>Spessore della nuvola</strong>, la sua <strong>Larghezza della nuvola</strong>, la
        sua <strong>Profondità della nuvola</strong> e la sua <strong>Rotazione della nuvola</strong>, la sua
        <strong>Densità della nuvola</strong> e un'<strong>Oscurità</strong> che, lasciata vuota, è quella dello
        strato. Assegnale due fotogrammi chiave e deriva, cresce o si scurisce tra i due; in più, segue il
        vento dello strato come ogni altra nuvola.</p>
      <p>Qualsiasi modifica delle nuvole sottrae il meteo ai dati: la fonte viene tolta e nessuna
        consultazione successiva può sovrascrivere ciò che hai impostato. Riscegli
        <strong>Open-Meteo</strong> come fonte e i tre strati dei dati tornano, al posto dei tuoi.
        L'unica eccezione è <strong>Allineamento dei cristalli</strong>, proposto solo su uno strato
        di cirri: nessun dato meteorologico lo misura, quindi resta modificabile con ERA5 selezionato. I
        cristalli che ruotano in modo casuale danno un anello semplice; le piastrine orizzontali e le
        colonne che rotolano danno pareli, archi e una colonna di luce.</p>
      <p>Sotto c'è la riga <strong>«Cielo:»</strong>, in sola lettura, e che non è nemmeno una
        consultazione. Uno sciame meteorico è una posizione sull'orbita terrestre e l'orbita di una
        cometa è un problema risolto, quindi la data e il luogo bastano a decidere entrambe. Indica
        cos'altro c'era in quella porzione di cielo: lo sciame e il suo tasso sopra il fondo sporadico,
        la cometa e la sua magnitudine, qualsiasi nova o supernova la cui curva di luce registrata copra
        quella notte (il pulsante 🌟 gira il testimone verso di essa), se l'orbita bassa
        era ancora illuminata dal Sole, se la Via Lattea o la luce zodiacale potevano essere viste.
        Da febbraio 2021 nomina anche i satelliti che hanno davvero attraversato quel cielo abbastanza
        luminosi da essere visti, il più luminoso con l'ora del suo passaggio sull'orologio
        del testimone, e dice quando alcuni formavano un treno di Starlink; il pulsante 🛰 porta la
        testina a ogni passaggio a turno, dal più luminoso, e gira il testimone verso di esso. 🌠 e ☄
        fanno lo stesso per la meteora successiva e per la cometa. Quando lo strumento arriva oltre la
        magnitudine 9, la riga precisa che le stelle sono disegnate solo fin dove arriva il catalogo di
        questo progetto; e un arcobaleno viene citato solo se è stata segnalata pioggia.
        Che qualcosa di tutto ciò spieghi qualcosa è la conclusione del lettore, mai l'affermazione del
        file.</p>
      <p><strong>Aerei</strong>, una scheda di <strong>Cielo</strong>, dice quali aerei un archivio contiene intorno al testimone. adsb.lol non chiede nulla. Flightradar24 chiede il tuo abbonamento e la sua chiave, digitata lì, che resta nella memoria della pagina finché non la ricarichi. Ogni richiesta consuma crediti di quell'abbonamento, di solito da 400 a 550 e al massimo circa 900: una è fatta quando si sceglie la fonte, poi quando cambia il luogo o l'ora. La riga sotto la chiave dice quanti voli sono stati tracciati, in quale raggio e a quale costo, o perché la fonte non ha risposto. Solo gli otto più vicini a metà della registrazione hanno una traccia, e fin dove puoi risalire dipende dal tuo piano (30 giorni per il meno caro). L'elenco dà il tipo, la marca di registrazione, la distanza, la direzione, l'altezza nel cielo e la quota di ogni volo all'istante mostrato, dal passaggio più vicino al più lontano: in un cielo chiaro un aereo è uno o due pixel, o meno, ed è quindi l'elenco a dire chi c'era. Scegline uno per girare la vista verso di lui e cerchiarlo sull'immagine; se non c'è ancora, la registrazione va al momento in cui c'è. Sceglilo di nuovo per togliere l'anello, che non figura in alcuna immagine tratta dalla scena. Girare la vista non cambia nulla nella registrazione, e nulla di tutto ciò vi è scritto: sono candidati compatibili, mai un'identificazione.</p>
    </div>

    <div class="group-doc">
      <h3>Fenomeno</h3>
      <p>L'oggetto stesso. Ovale o poligono, colore, trasparenza, alone, <strong>Brillantezza</strong>
        (quanto era abbagliante: una luce che non si riesce a guardare sbiadisce il campo intorno a sé,
        proietta le punte create dal diaframma e satura al bianco, cosa che nessun alone fa) e
        <strong>Sfocatura</strong> (quanto indistinti apparivano i contorni). Più forme possono
        condividere una stessa linea temporale (un velivolo, una fiamma che lo segue, un secondo
        oggetto), ciascuna con il proprio nome, e possono essere raggruppate, riordinate o eliminate dal
        menu contestuale della tela stessa.</p>
      <p><strong>Larghezza apparente</strong>, <strong>Larghezza reale</strong> e
        <strong>Distanza</strong> sono tre espressioni di una stessa relazione, tenute in accordo:
        modificane una qualsiasi e una delle altre due la segue; quella fissata da
        <strong>Mantieni</strong> non si muove mai. Solo l'angolo appartiene alla registrazione; la
        larghezza reale ne deriva, e la distanza è quella a cui la scena disegna la forma, un'ipotesi da
        provare e non un'affermazione. Attraverso un occhio con 60° su una tela di 360 pixel, un grado
        corrisponde esattamente a 6 pixel e la Luna piena a circa 3; così un oggetto largo 3,5 m a 90 m
        misura 13 pixel, non i 90 che un autore disegnerebbe senza aiuto. Sbagliare su questo è il modo
        più comune in cui una ricostruzione finisce per essere falsa.</p>
      <p>Quella distanza non viene mai salvata con la registrazione, e <strong>Ritira l'ipotesi di distanza</strong> la annulla. Una forma disegnata dentro una forma visibile più grande
        sta alla distanza di quest'ultima, appena davanti, così una luce su un velivolo resta sul
        velivolo.</p>
      <p><strong>Frequenza di campionamento</strong> è quanto spesso viene letto il puntatore durante la
        registrazione.</p>
      <p>Il selettore in cima a questo gruppo, <strong>Resoconto</strong>, dice come il resoconto è disegnato e modificato: <em>2D · forme</em>, gli angoli che il testimone ha disegnato, o <em>3D · corpi</em>, ciò che ha detto che fossero. Sceglierne uno apre la parte corrispondente di questo gruppo, e aprire una parte imposta il selettore; una lettura di un resoconto non ha forme, né selettore. Queste sono le <strong>Forme</strong> del gruppo: ciò che il testimone ha disegnato. I suoi
        <strong>Corpi</strong> sono ciò che il testimone ha detto che quelle forme erano, in 3D: ogni
        corpo nomina le forme che rappresenta e il modello con cui è disegnato, una forma predefinita, un
        modello del catalogo o un file glTF a un indirizzo. L'indirizzo può essere relativo al file della
        registrazione stessa, così un <code>sighting.json</code> e il <code>craft.gltf</code> accanto a
        esso funzionano insieme da qualsiasi pagina; il suo credito (nome e licenza) è obbligatorio
        prima che venga disegnato.
        <strong>Titolo della lettura</strong>, in cima a questa parte, indica ciò che la registrazione afferma — «Velivolo sulle sue zampe», «Aprile 2013: un modellino appeso a un filo» — ed è sempre offerto: scriverne uno crea la lettura prima che lo faccia un corpo. <strong>+</strong> aggiunge un corpo (e la lettura, quando la registrazione non ne ha):
        rappresenta la forma selezionata, nella sua direzione, alla distanza a cui la scena la disegna e
        grande quanto la rende lì la sua larghezza apparente, in un unico fotogramma chiave alla testina
        di riproduzione; sul terreno a quella distanza quando la linea di vista vi entra prima; senza
        forma, dove il testimone sta guardando. 🎯 gira il testimone verso il corpo. Una registrazione
        può contenere solo corpi: la sua ultima forma si può eliminare. Nel riquadro <strong>A</strong>, seguito dall'istante della testina di
        riproduzione, la posizione del corpo (dal testimone, o nel mondo), la dimensione e l'assetto
        sono mostrati come sono in quell'istante; modificarne uno scrive lì un fotogramma chiave, ed è
        così che un corpo riceve il suo movimento: spostare la testina, modificare di nuovo. Un tale
        fotogramma chiave non indica nient'altro, quindi la luce, la fiamma e le parti mobili del corpo
        proseguono come prima. Con questa parte aperta, un corpo si può anche prendere sull'immagine
        stessa: trascinarlo lo sposta di quanto gira il puntatore (sul rilievo quando sta al suolo, alla
        stessa distanza quando vola), e la rotellina sopra di esso lo avvicina o lo allontana. Il
        corpo mostrato è incorniciato da maniglie: un angolo lo ridimensiona nel suo insieme, un lato lo
        allunga in orizzontale, la parte superiore o inferiore lo alza, e lo stelo in alto lo gira quando
        il puntatore va a sinistra o a destra, e con Maiusc premuto lo fa beccheggiare
        quando il puntatore sale o scende e rollare quando va di lato.
        Tutto ciò scrive lo stesso fotogramma chiave dei campi, che mostrano dove è andato. Il movimento
        di un corpo è indicato nel file, e mostrato qui. L'immagine disegna i corpi, con le forme
        accanto come contorni con cui confrontarli, qualunque sia il gruppo aperto, tranne nella parte
        Forme, dove le forme sono disegnate da sole e per intero.</p>
      <p>Ciò che è accaduto nel cielo durante la registrazione, come fatti (un tiro laser, un lancio di razzo), non è nel gruppo Fenomeno ma in <strong>Cielo</strong>, accanto allo stato del cielo (precipitazioni, nuvole, vento): non è la lettura del resoconto, né lo scenario, che dura più dell'osservazione. La sua parte <strong>Fasci</strong> elenca i fasci di luce (un laser, un proiettore): i punti del loro percorso (dove lasciano l'emettitore, eventuali specchi, dove finiscono), la lunghezza d'onda, la potenza, la divergenza e quando sono accesi; la loro luminosità è ciò che l'aria ne diffonde, calcolata. La sua parte <strong>Proiettori da cielo</strong> elenca i proiettori a terra (skytracker, skyrose, fasci da cielo di un evento): dove si trova ciascuno e a che altezza, quanti fasci manda, l'intensità e la larghezza di ciascuno e il colore della sua luce, e come si muovono (fermi, in spazzata avanti e indietro, a ventaglio rotante, a quadrifoglio di skytracker), quanto si inclinano e con che cadenza; oltre ai fasci bianchi nell'aria, ciascuno illumina la base delle nuvole dove le incontra, una macchia che si muove con lui, ciò che se ne vede da lontano. La sua parte <strong>Lanci</strong> elenca i lanci di razzo, il loro percorso, motore e scia. La sua parte <strong>Lanterne</strong>, accanto, è una lettura del resoconto più che un fatto: lanterne volanti lasciate andare da terra, ciò che erano le sue luci. Ogni lancio indica da dove partono (in metri a est e a nord del luogo della registrazione), quante, tra quali secondi, quanto bruciano e a quale calore, le forme che rappresentano, il vento al suolo e in quota, la temperatura dell'aria e le sue raffiche, e la lanterna stessa: la sua luce, la sua forma (rotonda alla base e quadrata in cima, o a mongolfiera con la cima a lobi) e il colore della sua carta, che ne tinge la luce; i loro voli sono calcolati, ogni lanterna salendo, derivando e spegnendosi a modo suo. La sua parte <strong>Uccelli</strong> è anch'essa una lettura: stormi di uccelli presi per ciò che è stato visto. Ogni stormo indica la sua specie, quanti, la sua disposizione (un uccello solo, a V, a J, a scaglione, in fila, di fronte, un gruppo sparso, o uno stormo che vola da sé), il battito d'ali e il modo di volare, i colori e la luce di una città sotto di esso, e i punti del suo tragitto, su una linea del tempo propria come quella dei rientri; il volo di ogni uccello ne è calcolato, le ali che battono al ritmo della sua specie. La sua scheda <strong>Droni</strong> è anch'essa una lettura: droni presi per ciò che fu visto. Ognuno indica la sua cellula (un quadricottero, un «drufo» a forma di disco cerchiato di LED, o un drone ad ala fissa), quanti e come disposti (uno, un gruppo sparso, affiancati), dove punta il muso, il vento contro cui si inclina, se si sente, il suo colore e ogni luce della sua cellula (spenta, il colore, l'intensità in candele, quante volte lampeggia al secondo e per quanto), e i punti del suo tragitto su una linea del tempo propria: due punti nello stesso posto sono un volo stazionario. Il suo volo ne è calcolato: un multirotore si ferma dove si ferma il tragitto, parte e rallenta dolcemente, e si inclina verso dove va e contro il vento. La sua scheda <strong>Palloni</strong> è anch'essa una lettura: palloni presi per ciò che è stato visto. Ciascuno indica il suo tipo (una mongolfiera, un palloncino di lattice, a LED o metallizzato, rotondo, a stella, a cuore o a forma di personaggio, un pallone pilota o un pallone sonda, un pallone stratosferico, pressurizzato o infrarosso, un pallone solare o frenato, un pallone scherzo sopra candele, quante accese, o sopra un razzo, un pallone antigrandine e la quota a cui si accende la sua torcia) e ciò che differisce dal suo tipo (il gas con cui è gonfiato, il suo peso), da dove e quando è lasciato andare, un solo pallone o un gruppo (quanti, in quale intervallo, entro quale raggio, con quale differenza di gonfiaggio), il vento al suolo e uno in quota, la temperatura e le raffiche dell'aria, la quota tenuta dal pilota di una mongolfiera, il cavo di un pallone frenato, la lampada di un pallone pilota, e per quanto tempo è calcolato il suo volo. Il suo volo ne è calcolato: sale per quanto il suo gas o la sua aria calda sollevano oltre il suo peso, si gonfia man mano che l'aria si rarefà fino a scoppiare o galleggiare, e segue il vento di ogni quota. La sua scheda <strong>Dirigibili</strong> lo è pure: un dirigibile floscio, uno Zeppelin NT, un dirigibile luminoso, un aerostato frenato o un grande dirigibile rigido, il suo vento, i suoi colori, la sua insegna accesa o no e il suo colore, l'involucro illuminato di un dirigibile luminoso, ogni luce del suo tipo, e i punti del suo percorso su una linea del tempo propria, come per un drone; un aerostato frenato resta al suo primo punto, la prua al vento. La sua scheda <strong>Aquiloni</strong> è anch'essa una lettura: aquiloni presi per ciò che è stato visto. Ciascuno indica il suo tipo (a rombo con la coda, delta, a scatola, o un Circoflex, anello di Mylar di qualche metro, quasi immobile e che scintilla) e ciò che differisce dal suo tipo (la superficie della vela, il peso), i suoi colori, dove sta chi lo fa volare, quanto filo ha e quanto pesa, quando viene srotolato e riavvolto e a che velocità, il vento a 10 m e uno più in alto, la temperatura dell'aria e le sue raffiche lungo il vento e di traverso, i suoi LED accesi o no, la loro luminosità e il loro colore, e le lanterne di carta appese al filo, quante, a che distanza, la loro luminosità e il loro peso. Dove vola ne è calcolato: dove portanza, resistenza, peso e trazione del filo si equilibrano nel vento della sua altezza; ondeggia nelle raffiche, sale man mano che il filo viene srotolato, vola più basso con le lanterne, e resta a terra con vento troppo debole. La sua scheda <strong>Rientri</strong> elenca i rientri atmosferici, ciascuno di un tipo scelto da un elenco che ne dice la natura: una meteora o un bolide, arrivato da sé, o un satellite, uno stadio di razzo o una capsula, messi in orbita, di cui solo l'oggetto si nomina secondo il catalogo dei satelliti; uno nuovo parte da ciò che il suo tipo è di solito (distanza, velocità, durata, quote, pezzi), da sostituire con il percorso che le sue fonti stabiliscono, o con dove l'ha visto il testimone (dove è apparso e si è spento, azimut e altezza, e per quanto tempo), da cui il percorso è dedotto. Un modulo può aggiungere tipi. La sua scheda <strong>Aurore</strong> elenca le aurore della notte: quanto era agitato il campo magnetico (l'indice planetario Kp, o oltre 9 l'indice Hp del GFZ, senza tetto), da cui discendono il bordo dell'ovale, i suoi archi e la loro luminosità, e il rosso di una tempesta, ciascuno dei quali può essere indicato altrimenti (il bordo da un satellite, un arco misurato), e quando c'è. La sua luce è calcolata lungo ogni linea di vista attraverso l'alta atmosfera, verde in basso e rossa in alto, i suoi archi distesi lungo il campo, così che appare come un bagliore sull'orizzonte dal lato del polo da lontano, come archi e drappeggi più vicino, e come una corona da sotto; l'occhio adattato alla notte la vede più grigia di una fotocamera. La casella <strong>Cielo dalle fonti</strong>, spuntata per impostazione predefinita, mette nel cielo ciò che le fonti sanno di quella data e di quel luogo (le meteore degli sciami e gli sporadici, i bolidi registrati da una rete di telecamere, i rientri noti, i satelliti tracciati, l'aurora che implica l'attività geomagnetica archiviata dal GFZ, quando non ne è indicata nessuna); non spuntata, il cielo contiene solo ciò che dice la registrazione. Sotto ogni rientro, <strong>Nelle fonti</strong> dice che cosa ne fanno le registrazioni, entro gli errori di un testimone (±6 min, direzione ±45°, altezza sovrastimata, durata ×/÷3): noto (un bolide della Global Meteor Network, l'oggetto che nomina nel catalogo dei satelliti, un rientro visto cadere vicino a qui), possibile (un rientro registrato quel giorno, in un punto della sua orbita), atteso e assente (un bolide luminoso di notte sotto un cielo che la rete sorveglia, un oggetto messo in orbita dal 1957 di cui il catalogo non ha nulla), impossibile (in orbita prima del 4 ottobre 1957), o un'assenza che non dice nulla (una meteora debole, un cielo che nessuno sorveglia, una data anteriore alle registrazioni), e perché. Una meteora si dice compatibile con uno sciame attivo quella notte quando il suo percorso, prolungato all'indietro, passa a meno di 20° dal radiante dello sciame, mai con certezza una delle sue meteore; altrimenti sporadica, come la maggior parte. Un campo vuoto mostra, in grigio, il valore usato. Sono disegnati qualunque sia il gruppo aperto.</p>
    </div>

    <div class="group-doc">
      <h3>Suono</h3>
      <p>Metà di ciò che rende strani questi resoconti è il suono, il più delle volte la sua assenza.
        Un <strong>tipo</strong> (ronzio, fischio, rombo, crepitio, o nessuno), un
        <strong>Volume</strong> e un <strong>Tono</strong>, con fotogrammi chiave sullo stesso
        orologio della forma: un velivolo posato in silenzio al suolo e udito solo al decollo sono due
        fotogrammi chiave.</p>
      <p>Il suono è <em>sintetizzato</em> a partire da quella descrizione, esattamente come la forma è
        disegnata a partire dalla sua, senza alcun costo di audio incluso. Una registrazione che ha
        davvero catturato il suono può invece puntare al file audio. Nota la differenza tra i due
        silenzi: <em>nessuno</em> significa che il testimone ha dichiarato di non aver sentito nulla;
        nessuna traccia sonora significa che nessuno gliel'ha chiesto.</p>
      <p>Volume e altezza scorrono da un fotogramma chiave al successivo; il tipo e il file audio
        cambiano al fotogramma chiave. Un file audio su un altro sito deve essere servito a qualsiasi
        origine (CORS), e un browser non riproduce nulla finché il lettore non ha fatto clic una volta
        sulla pagina.</p>
    </div>

    <div class="group-doc">
      <h3>Foto</h3>
      <p>Fotografie del luogo, sovrapposte alla scena per poterle confrontare. <strong>Aggiungi da un indirizzo</strong> prende un'immagine servita a qualsiasi origine (lo sono quelle dei casi di
        rr0.org); <strong>Aggiungi un file</strong> ne incorpora una dal tuo disco nella
        registrazione, con un'indicazione sul suo peso. Assegnale un <strong>Nome</strong>, dei
        <strong>Crediti</strong> e il loro link, di' se è stata scattata in un istante (<strong>Scattata a</strong>)
        dell'osservazione e se qualcuno ci ha disegnato sopra (<strong>Disegno sopra</strong>), e impostane
        l'<strong>Opacità</strong> iniziale: il lettore la farà scorrere in seguito.</p>
      <p>Un <strong>video</strong> si sovrappone allo stesso modo e segue la timeline: indicate dove <strong>inizia</strong>, quale parte del file e a che velocità (il rallentatore di una trasmissione). Allinearlo al punto di lettura scrive una chiave, perché la sua camera si muove; <strong>Togliere l'allineamento di questo istante</strong> la riprende. Il suo indirizzo deve permettere agli altri siti di leggerlo: non una pagina YouTube.</p>
      <p>Sotto un video, <strong>Oggetti del video</strong> segue ciò che vi si muove, come fa il mcDonald UAP Toolkit (Haqq-Misra 2026), ma in questa pagina: nulla viene inviato. Aprire la sezione avvia l'analisi sul file e sul tratto del video; <strong>Analizza</strong> lo legge, con l'avanzamento indicato sopra il video, che segue i fotogrammi letti. Ogni fotogramma è letto così come è stato codificato; in ciascuno si trovano le piccole macchie che spiccano su ciò che le circonda, più chiare o più scure a scelta, e che non c'erano un decimo di secondo prima, poi seguite di fotogramma in fotogramma in una traccia per oggetto, tenuta quando è <strong>visto almeno</strong> quanto indicato (5 s di default, mai più del tratto letto). Per una camera che tiene una scena (una torretta su un'isola, un treppiede), <strong>Sottrai lo sfondo tenuto</strong> toglie prima quella scena, tenuta allineata mentre scivola, perché i punti deboli che la attraversano risaltino. Per ogni oggetto dà la sua velocità attraverso l'immagine, il battito della sua luce e della sua dimensione con il loro spettro (il battito d'ali di un uccello è un picco stretto), e ciò che si sa della camera e della scena trasforma i pixel in metri: il campo in larghezza, una cosa di lunghezza nota, distanze supposte, o la velocità e la quota di una camera a bordo di un aereo. Ogni oggetto occupa una riga delle misure, ordinabili per qualsiasi colonna: per quanto tempo e in quanti fotogrammi è stato visto, la sua velocità, la sua luce, la sua dimensione sullo schermo e, una volta noto il mondo, dimensione, distanza e velocità in esso; il suo colore indica la sua curva nello spettro, a trattini, a punti e poi a tratto-punto oltre l'ottava. L'analisi è consegnata come una pagina a sé (<strong>Rapporto (HTML)</strong>), come i suoi dati (<strong>Dati (JSON)</strong>) o stampata (<strong>Stampa / PDF</strong>). <strong>Aggiungi alla testimonianza</strong> fa di ogni oggetto una forma della testimonianza, dove puntano i suoi pixel secondo l'allineamento del video a ogni istante (ogni decimo di secondo), la sua dimensione l'angolo coperto dai suoi pixel, la sua prima direzione e la sua prima dimensione segnate <em>misurate</em>, con il video nominato (annullabile). Una lettura vi è allora tenuta allo strumento: una direzione al suo errore, una dimensione a ciò che risolve al campo inquadrato, e una dimensione non più grande di così è solo un limite. Allinea prima il video sulla scena e collocalo all'istante che mostra.</p>
      <p>Sotto ogni foto o video, <strong>Metadati del file</strong> mostra tutto ciò che il suo file dice di sé: l'apparecchio e le sue impostazioni, il programma, le date, la posizione, le tracce di un video e la regolarità della sua cadenza. Un avviso viene per primo quando il file dice che l'immagine è stata generata o composta di parti generate (un tipo di fonte digitale IPTC, un generatore di immagini o video nominato in un campo, le impostazioni di un generatore lasciate in un PNG); dice anche quando ci sono Content Credentials (C2PA), senza verificarne la firma, e quando nessun campo nomina un apparecchio. Niente di ciò prova che un'immagine sia autentica o falsa: chiunque può scrivere questi campi, e la maggior parte delle immagini passate da un social network li ha persi.</p>
      <p>Finché questo gruppo è aperto, la tela appartiene alla foto selezionata, con la cornice
        tratteggiata in blu: <strong>trascina</strong> su di essa per girarla (un trascinamento fuori
        da essa gira ancora il testimone), usa la <strong>rotellina</strong> per cambiarne il campo,
        oppure digita <strong>Direzione</strong>, <strong>Beccheggio</strong>, <strong>Rollio</strong>
        e <strong>Campo verticale</strong>, oppure premi <strong>Usa la posa del testimone</strong> per
        partire da quella. Per misurare invece di andare a occhio, <strong>Aggiungi un punto di riferimento</strong> prepara due clic: un dettaglio sulla foto, poi lo stesso dettaglio nel
        rendering. Due punti di riferimento girano la foto per farli coincidere, tre o più ne adattano
        anche il campo; ciascuno ha un nome e un residuo, verde entro un grado, arancione entro tre,
        rosso oltre, e ciascuna delle sue estremità si può trascinare. Su un video, un punto di riferimento appartiene al fotogramma in cui è stato nominato: solo quelli di quell'istante sono elencati e adattati, e allineano lì il video. <strong>Adotta come posa del testimone</strong> scrive allora direzione, beccheggio e rollio adattati nella posa alla
        testina di riproduzione, come una misura, con la sua provenienza. <strong>Foto stradali nei dintorni</strong> chiede a Panoramax le immagini scattate entro 300 m dal punto del testimone,
        ciascuna già allineata in direzione.</p>
      <p>Sotto una foto, <strong>Cerca i riflessi</strong> cerca nella foto scelta i riflessi fantasma dell'obiettivo:
        le copie tenui di una luce intensa che il vetro dell'obiettivo rimanda, ciascuna dall'altra
        parte dell'asse dell'obiettivo rispetto alla sua luce, alla stessa distanza, qualunque sia la sua
        forma: un punto, il grande disco pallido di un lampione, una facciata illuminata capovolta. Ogni
        riflesso trovato viene cerchiato sulla foto, là dove sta sulla scena (si vede così che la luce di un
        riflesso è un lampione della scenografia), e unito alla sua luce da una linea tratteggiata che passa per
        l'asse; la frase sotto dice quanti, e con quale certezza: uno solo e piccolo può essere un caso,
        più d'uno sullo stesso asse, o uno la cui forma intera corrisponde a quella della sua luce,
        difficilmente. Il riflesso di una luce fuori dall'immagine (la Luna appena fuori campo) non può
        essere riconosciuto a partire da essa. Quando quell'asse non è il centro dell'immagine, la foto è stata
        ritagliata. <strong>Nascondi i riflessi</strong> li toglie dalla scena, per vedere la foto sotto, e <strong>Mostra i riflessi</strong> li rimette. La foto deve essere leggibile: un file vostro lo è sempre, un indirizzo solo se il
        suo sito lo consente. La ricerca, e ciò che le serve, vengono caricate solo se la chiedete, come
        tutto ciò che tratta le foto: una registrazione che non ne ha nessuna non ne carica nulla.</p>
      <p><strong>La mappa del testimone</strong>, inserita nella scena, è disegnata sulla fotografia del suolo di oggi. Passarci sopra: un menu, accanto ai suoi pulsanti di zoom, la pone su un'altra mappa quando ce n'è una del luogo, le fotografie aeree dell'IGN dal 1950 in Francia, le carte topografiche dell'USGS negli Stati Uniti. Quella scelta è conservata nella registrazione, e il suo periodo resta scritto sulla mappa: Socorro (1964) si apre così sul foglio del 1959, dove è disegnata la pista presa dall'auto di pattuglia.</p>
      <p><strong>Mappe</strong> ne aggiunge altre a quel menu, da qualsiasi servizio che serva tasselli: dare un <strong>nome</strong>, un <strong>periodo</strong>, l'<strong>indirizzo dei tasselli</strong>, con <code>{z}</code>, <code>{x}</code> e <code>{y}</code> al posto dello zoom, della colonna e della riga (o <code>{bbox-epsg-3857}</code> per un servizio WMS), e un <strong>credito</strong>. Spuntare <strong>Mostrata all'apertura della mappa</strong> perché la mappa si apra su di essa. Il servizio deve lasciare che altri siti leggano i suoi tasselli, e una chiave scritta nell'indirizzo può essere letta da chiunque riceva la registrazione. Un'immagine data al suo posto, dal disco o a un indirizzo, passa tra le immagini sulla mappa, per esservi collocata.</p>
      <p><strong>Immagini sulla mappa</strong> pone una propria immagine sulla mappa mostrata, qualunque sia: una pianta pubblicata in una rivista, uno schizzo, una carta scansionata. Dare un file, tenuto dentro la registrazione, o un indirizzo; poi <strong>Posiziona sulla mappa</strong> e trascinare l'immagine per spostarla, il suo angolo giallo per ridimensionarla e ruotarla. Il suo centro, la larghezza al suolo, la direzione della parte alta e l'opacità si possono anche scrivere. Il suo credito è elencato con gli altri. Prima di condividere la registrazione, assicurarsi di poter pubblicare l'immagine.</p>
      <p><strong>Tracciati dell'investigatore (KML, KMZ, GeoJSON)</strong> legge un file Google Earth, o il GeoJSON che scrive ogni GIS (QGIS, PANs Detector), e aggiunge ciò
        che disegna: linee di vista, assi, contorni e segnaposto, con i loro nomi, colori e altezze. Sono
        mostrati sulla scena e sulla mappa nel loro colore, tratteggiati sulla mappa, come
        dell'investigatore e non della ricostruzione: nulla vi si adatta, e ciascuno è attribuito al file da
        cui proviene finché non si dice di meglio. Rinominane uno, indica la sua <strong>fonte</strong> o
        eliminalo; il lettore offre un pulsante per nasconderli tutti. I nomi compaiono accanto a ciò che nominano, sulla scena come sulla mappa; la mappa si allarga per inquadrare ciò che è vicino al testimone (una linea che fila verso l'orizzonte è lasciata filare) e ogni fonte figura nei crediti. Le tracce GPS (<code>gx:Track</code>) sono lette come linee. Un GeoJSON che dichiara un sistema di coordinate diverso dal WGS 84 è rifiutato anziché letto come gradi: riproiettalo in EPSG:4326 prima.</p>
      <p>Una foto vale da un solo punto, quindi allinearla registra anche <em>da dove</em> è stata
        allineata: la posizione del testimone alla testina di riproduzione. Durante la riproduzione
        svanisce in dissolvenza quando il testimone si allontana da quel punto (piena entro 2 m,
        scomparsa oltre 20 m) e ricompare quando lui ritorna, invece di mostrare un confronto che non
        regge più.</p>
    </div>

    <div class="group-doc">
      <h3>File</h3>
      <p>I file di cui è fatta la registrazione, scelti uno alla volta sopra la scheda: la registrazione stessa, e ogni allegato che porta come istantanea accanto a sé (rilievo, foto del suolo, strade, acque, ferrovie, colture, aria in quota, foto della mappa; vedi <code>snapshots</code> nel formato). Il selettore indica ogni file solo per ciò che contiene; dov'è lo dice il suo campo file: un indirizzo, che puoi sostituire con un tuo file o con un altro indirizzo. Dare a un allegato l'indirizzo della registrazione stessa lo conserva dentro la registrazione, il cui testo è allora mostrato sotto con la sezione dell'allegato evidenziata; un indirizzo dove non c'è ancora un file è quello dove Salva lo scriverà. Un allegato dice quando e da chi è stato rilevato, con <strong>Aggiorna</strong> per rilevarlo di nuovo, <strong>Salva</strong> per averne il file, e il suo testo da modificare quando è JSON. Anche il meteo, il luogo, il cielo notturno e la scenografia lo sono, dentro la registrazione o in un proprio file. Qualunque cosa si scelga, <strong>Salva</strong> ne dà i dati. Ogni fonte che l'editor o la scena interrogherebbe (geocodificatore del luogo, atlante del cielo notturno, rilievo, immagini, strade, acque, ferrovie, colture, aria in quota, meteo) si sceglie nel suo gruppo (Luogo, Ambiente, Cielo), un tipo di dati alla volta (<strong>Dati</strong>, poi la sua fonte), tra il servizio interrogato in diretta e <strong>File</strong>. <strong>File</strong> legge quei dati dai file della registrazione e rimanda al suo elemento qui; un file non ancora rilevato lo è subito. Nulla è conservato senza che tu lo chieda: una volta arrivata la scenografia di un luogo, l'editor chiede quali gruppi di dati conservare nell'osservazione, ciascuno spuntato; <strong>Conserva la selezione</strong> li rileva subito, e gli altri sono richiesti a ogni lettura, per un file più leggero che beneficia degli aggiornamenti delle fonti. Gli oggetti della scenografia dati dal rilievo (edifici, alberi, arredo urbano) ne fanno parte: lasciati in diretta, si salvano solo quelli che hai modificato, e gli altri vengono richiesti al rilievo a ogni lettura; se non ne dà più uno che l'osservazione nomina, la scena lo segnala.</p>
      <p>La registrazione stessa. <strong>Carica un file di osservazione</strong> porta dentro una registrazione esistente, <em>dal proprio disco</em> o, con un clic su queste parole, <em>da un indirizzo</em>, ed <strong>Salva</strong> ti
        consegna il file. <strong>Esporta in KML</strong> ti consegna invece un file Google Earth con ciò che la ricostruzione ha di cartografabile: dove stava il testimone, il suo percorso se si è spostato, la direzione dichiarata per ogni fenomeno a ogni fotogramma chiave, dove una lettura colloca ciò che si sarebbe visto, e i tracciati importati, restituiti come sono arrivati. Aprilo in Google Earth o in QGIS e sovrapponilo alla tua geometria. Una linea di vista è una direzione e nient'altro: è tracciata su cinque chilometri convenzionali che la sua stessa descrizione dichiara tali — leggine l'azimut, non l'estremità. Le altezze sono contate dal suolo da cui il testimone è partito, come il file precisa. <strong>Esporta in GeoJSON</strong> scrive la stessa cosa nel formato che legge ogni GIS: WGS 84 senza membro <code>crs</code>, come la RFC 7946 esige, e ogni figura dice a quale gruppo appartiene e da che cosa sono contate le sue altezze, poiché il GeoJSON non ha parola né per l'uno né per l'altro. Un punto dopo questa scheda indica che la registrazione contiene modifiche non salvate; caricare un altro file o un altro indirizzo mentre ne contiene chiede prima conferma. Sotto, la stessa registrazione come testo JSON, tenuta allineata nei due
        sensi: ciò che cambi nel modulo o nel rendering vi compare, e un testo che si interpreta
        diventa la registrazione appena smetti di digitare (il cursore di lettura resta dov'era). Un
        testo che non si interpreta è segnalato sulla sua riga e non cambia nulla finché non lo fa.</p>
      <p>L'editor conosce il formato: <kbd>Ctrl</kbd>+<kbd>Spazio</kbd> elenca le chiavi che un
        oggetto può avere, con ciò che il modello dice di ciascuna, e le parole che una chiave
        accetta. Viene scaricato solo alla prima apertura di questo gruppo, quindi non costa nulla a
        chi non lascia il modulo.</p>
      <p><strong>Moduli</strong>, l'ultima voce del selettore, aggiunge ciò che altri pubblicano: immagini, rilievo, modelli 3D, una fonte meteo, un evento del cielo. Incolla l'indirizzo di un modulo e premi <strong>Aggiungi</strong>: i tuoi moduli restano in questo browser, possono essere disattivati o rimossi, e salvati in un file per caricarli altrove. <strong>Citato da questa registrazione</strong> dice che la registrazione ne ha bisogno. <strong>Verifica</strong> confronta un modulo con ciò che UFO@home si aspetta da esso e dice cosa non va e cosa non ha potuto provare, interrogando i suoi servizi con il luogo e la data della registrazione; non dice nulla sull'esattezza dei suoi dati né sulla sua sicurezza. Vedi <a href="/docs/modules/">come aggiungere i tuoi</a>.</p>
    </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>Indica qualsiasi cosa e dirà il suo nome</h2>
    <p>Passare sopra la scena nomina ciò che sta sotto il puntatore. Una stella dà il suo nome, e con <kbd>Alt</kbd> premuto la sua
      magnitudine e quanto era alta: «Venere, mag −4, 8° sopra l'orizzonte» risponde da sola a una
      segnalazione di una luce brillante vicino all'orizzonte, dove un semplice nome non lo farebbe. Il
      Sole, la Luna, i pianeti e qualsiasi cometa visibile quella notte rispondono allo stesso modo, e
      così tutto ciò che è nell'ambiente: un edificio, un albero, un altro testimone.</p>
    <p>Ciò che il terreno nasconde non risponde. Una stella dietro una collina è invisibile quanto una
      sotto l'orizzonte, quindi nessuna delle due viene proposta: una ricostruzione non è un elenco di
      ciò che c'è nel cielo, è ciò che poteva essere visto da dove si trovava il testimone.</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Regole da conoscere</h2>
    <div class="prose-wide">
      <ul class="plain">
        <li><strong>Un fotogramma chiave si mantiene, non sfuma.</strong> Una forma assente da un
          fotogramma chiave successivo resta com'era; una il cui primo fotogramma chiave è a cinque
          secondi è già dipinta, in quello stato, da zero. Per far smettere di vedere qualcosa, dagli
          un fotogramma chiave con trasparenza 1.</li>
        <li><strong>Il dichiarato prevale sul dedotto.</strong> «È entrato in una nuvola» è affermato
          dal testimone, mai calcolato dalla geometria: questo formato descrive un'apparenza in un
          campo visivo, non una posizione nello spazio, quindi nulla in esso <em>può</em> sapere se una
          nuvola si è frapposta.</li>
        <li><strong>In pausa è in pausa.</strong> La pioggia che cade, lo scintillio delle stelle, i
          fulmini, i riflessi dell'obiettivo, il suono ambientale: tutto si ferma con il lettore. Una
          riproduzione in pausa è un istante di un avvistamento; un meteo che continuasse sopra di esso
          sarebbe la tua stanza, non la serata del testimone.</li>
        <li><strong>Fuori dalla vista, nulla gira.</strong> Una scena che è stata superata scorrendo, o
          in un pannello chiuso, non disegna né calcola nulla, e una riproduzione in corso viene messa
          in pausa. Viene ridisegnata al ritorno, e il pulsante di riproduzione riavvia la riproduzione.</li>
        <li><strong>Nulla è inventato.</strong> Dove i dati non esistono (prima del 1940 per il meteo,
          prima del 1957 per i satelliti, prima del 2021 per gli elementi orbitali), il campo
          resta modificabile e l'interfaccia dice quale dei due casi si applica.</li>
              <li><strong>Il testo e l'immagine si seguono.</strong> Finché il gruppo File è aperto, mettere il cursore in un oggetto dello scenario o in una forma del testo lo seleziona sull'immagine, e selezionarlo sull'immagine seleziona le sue righe nel testo (il gruppo resta aperto: il testo ha la priorità sul pannello di ciò che clicchi). Le righe modificate dal caricamento della registrazione, o dall'ultimo salvataggio o esportazione, hanno una barra blu nel margine e una tinta chiara. <kbd>F7</kbd> va alla zona modificata successiva, <kbd>Maiusc</kbd>+<kbd>F7</kbd> a quella precedente. Ciò che modifichi, o annulli, sul modulo o sull'immagine viene mostrato allo stesso modo nel testo, che abbia il focus o no. <kbd>Ctrl</kbd>+<kbd>F</kbd> (<kbd>Cmd</kbd>+<kbd>F</kbd>) cerca nel testo, e sostituisce.</li>
              <li><strong>Tutto si può annullare.</strong> <em>Annulla</em> e <em>Ripristina</em>, in alto a destra dell'editor (in un caso, a destra dell'intestazione dell'evento aperto), o <kbd>Ctrl</kbd>+<kbd>Z</kbd> e <kbd>Ctrl</kbd>+<kbd>Maiusc</kbd>+<kbd>Z</kbd>, tornano indietro e avanti su ciò che hai cambiato, in qualsiasi gruppo e sul render. La cronologia è quella dell'editor di testo del gruppo File, caricato la prima volta che tocchi qualcosa, e dimenticata quando si carica un'altra registrazione. Eliminare qualcosa (una forma, un elemento della scenografia, un momento con nome), con il suo cestino o con <kbd>Canc</kbd> o <kbd>Backspace</kbd>, non chiede nulla: annullare lo rimette.</li>
      </ul>
    </div>

  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>Che cosa ti consegna Salva</h2>
    <div class="prose-wide">
      <p><strong>Salva</strong> ti consegna un file JSON. Quel file <em>è</em> l'intera
        registrazione: non c'è nessun account, nessun database e nessuna copia conservata qui. Ospitalo
        dove vuoi. Ciò che contiene, campo per campo, è sulla pagina del <a href="/docs/format/">file
        di avvistamento</a>.</p>
      <p>Cosa farne dopo ha le sue pagine, con esempi che puoi eseguire e copiare:
        <a href="/docs/share/">condividere un'osservazione</a>, cioè un link da inviare o due righe di
        HTML in una tua pagina, e <a href="/docs/format/components/">i componenti</a>, se vuoi scegliere
        quale carica quella pagina.</p>
    </div>
  </div>
  </section>
`
  }
}
