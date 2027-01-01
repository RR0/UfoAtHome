import { DocsFormatSubpage } from "./DocsFormatSubpage.js"
import { DocsFormatContextPage } from "./DocsFormatContextPage.js"
import type { Said, SiteLanguage } from "../SitePage.js"

/**
 * The timeline: what was seen, instant by instant, as an observation's file states it. One of its most important properties, and the
 * longest to say, so it has a page of its own under the observation's (see DocsFormatSubpage); its section keeps the id it had there.
 */
export class DocsFormatTimelinePage extends DocsFormatSubpage {

  static readonly TITLE: Said<string> = { en: "The timeline", fr: "La timeline", es: "La línea de tiempo", it: "La timeline" }

  constructor() {
    super("docs/format/timeline", DocsFormatTimelinePage.TITLE, {
      en: "What the witness saw, instant by instant: the shapes of the phenomenon, where they were in their sky and how large, from one keyframe to the next.",
      fr: "Ce que le témoin a vu, instant par instant : les formes du phénomène, leur place dans son ciel et leur taille, d'une image clé à la suivante.",
      es: "Lo que vio el testigo, instante a instante: las formas del fenómeno, dónde estaban en su cielo y de qué tamaño, de un fotograma clave al siguiente.",
      it: "Ciò che il testimone ha visto, istante per istante: le forme del fenomeno, dove erano nel suo cielo e quanto grandi, da un fotogramma chiave al successivo."
    }, {
      en: "How a sighting's file states what was seen: keyframes, shapes, their direction and apparent size, their order and groups.",
      fr: "Comment le fichier d'une observation dit ce qui a été vu : images clés, formes, leur direction et leur taille apparente, leur ordre et leurs groupes.",
      es: "Cómo dice el archivo de una observación lo que se vio: fotogramas clave, formas, su dirección y su tamaño aparente, su orden y sus grupos.",
      it: "Come il file di un'osservazione dice ciò che è stato visto: fotogrammi chiave, forme, la loro direzione e dimensione apparente, il loro ordine e i loro gruppi."
    })
  }

  protected body(language: SiteLanguage): string {
    const sections = { en: () => this.en(), fr: () => this.fr(), es: () => this.es(), it: () => this.it() }[language]()
    return `
<section class="band">
  <div class="wrap prose-wide">
${sections}
  </div>
</section>
`
  }

  private en(): string {
    return `
    <h2>What was seen</h2>
    <p><code>timeline.keyframes</code> is a list of <code>{ t, shapes }</code>, <code>t</code> in
      milliseconds from the start. Each shape carries a <code>sourceId</code> — several shapes can
      share one timeline (the phenomenon, a trailing flame, a second light) — and a <code>shape</code>. <code>timeline.span</code>
      states how long the sighting lasts, in milliseconds, when it outlasts the last keyframe: a phenomenon that leaves the
      picture before the film ends. Without it the timeline is taken to end with its last keyframe and is stretched over the
      sighting's declared length, so everything the recording places moves slower than the film it is laid over.</p>
    <pre data-json="timeline.keyframes.shapes.shape"><code>{
  "kind": "oval",
  "bounds": { "x": 0, "y": 0, "width": 0, "height": 0 },
  "color": "#39ff14",
  "angle": 0,
  "transparency": 0,
  "haloScale": 1.5,
  "brightness": 0,
  "blur": 0,
  "selected": false,
  "title": "the phenomenon",
  "angular": { "widthDeg": 1.2, "heightDeg": 0.4 },
  "aim": { "azimuthDeg": 353.6, "altitudeDeg": 0.6 }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Field</th><th>Meaning</th></tr>
      <tr><td><code>kind</code></td><td><code>oval</code>, or <code>polygon</code>, which then also takes <code>points</code>: <code>[{ x, y }]</code> in pixels from the top-left corner of <code>bounds</code>, spanning its width and height, so that the outline is stretched with it when the angle resizes the box. When <code>bounds</code> is left out (the usual case: it is derived from <code>aim</code> and <code>angular</code>), write <code>points</code> as FRACTIONS of the box, 0 to 1, not pixels</td></tr>
      <tr><td><code>title</code></td><td>Its name, shown when the pointer is over it; one string, or one per language</td></tr>
      <tr><td><code>color</code></td><td>Any CSS colour</td></tr>
      <tr><td><code>angle</code></td><td>Its tilt, in radians about its own centre, positive clockwise on screen</td></tr>
      <tr><td><code>transparency</code></td><td>0 opaque to 1 invisible</td></tr>
      <tr><td><code>haloScale</code></td><td>The glow around it; 0 is none</td></tr>
      <tr><td><code>brightness</code></td><td>How dazzling: a veil, aperture spikes, a core clipped to white</td></tr>
      <tr><td><code>blur</code></td><td>How indistinct the witness said the edges looked</td></tr>
      <tr><td><code>angular</code></td><td>Its apparent size in degrees — see below</td></tr>
      <tr><td><code>aim</code></td><td>Where it was in the witness's sky: the direction of its centre, <code>azimuthDeg</code> clockwise from true north and <code>altitudeDeg</code> above the horizon. Not the way the witness was facing, which is the pose's <code>headingDeg</code> and <code>pitchDeg</code> (see <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.en}</a>). From one keyframe to the next it moves as things do: slowing down before it stops and gathering speed after, and always where you say at the instants you say. Two keyframes less than a tenth of a second apart are a jump, and stay one.</td></tr>
    </table>
    </div>
    <p><strong><code>aim</code> places it, <code>angular</code> sizes it.</strong> <code>bounds</code>
      is those two projected onto the fixed 640×360 canvas at the pose's own heading and field of
      view, through the recording's own instrument; it is re-derived on load, so a file survives a
      change of canvas, of field of view, of instrument, or of where the witness was looking. If the
      pixels and the angles ever disagree, the angles win: moving <code>bounds</code> in a file does
      nothing while <code>aim</code> is there. A file written by hand can leave <code>bounds</code>
      out entirely.</p>
    <p><code>timeline.order</code> is the back-to-front paint order, <code>timeline.groups</code> the
      groups of shapes, <code>{ id, title, members }</code>: a member is a shape's <code>sourceId</code> or another group's
      <code>id</code>, so that a group may hold groups (a phenomenon and the lights of it that blink together); a shape or a group
      is in one group at most, and a group has 2 members at least. Both optional. A group of three lights or more may say what the
      witness said of the sky between them, <code>starsBetween</code>: <code>"none"</code> (no star showed between them) or
      <code>"seen"</code>. The editor's sky line then says what it is worth, from the stars that passed between the lights down to
      what the witness could see, one magnitude short of it for a witness looking at the lights, and the reader puts it on a chip
      of the Assessment nest. It is set in the shapes' form, "Stars between these lights".</p>
`
  }

  private fr(): string {
    return `
    <h2>Ce qui a été vu</h2>
    <p><code>timeline.keyframes</code> est une liste de <code>{ t, shapes }</code>, <code>t</code> en
      millisecondes depuis le début. Chaque forme porte un <code>sourceId</code> et
      une <code>shape</code> ; plusieurs formes peuvent partager une même chronologie (le phénomène, une flamme qui traîne, une seconde lumière).
      <code>timeline.span</code> indique la durée de l'observation, en millisecondes, quand elle se prolonge au-delà de la
      dernière image clé (par exemple un phénomène qui quitte l'image avant la fin du film). Sans ce champ, la chronologie est censée finir
      à sa dernière image clé et elle est étirée sur toute la durée déclarée de l'observation : tout ce que place
      l'enregistrement avance alors moins vite que le film sur lequel il est posé.</p>
    <pre data-json="timeline.keyframes.shapes.shape"><code>{
  "kind": "oval",
  "bounds": { "x": 0, "y": 0, "width": 0, "height": 0 },
  "color": "#39ff14",
  "angle": 0,
  "transparency": 0,
  "haloScale": 1.5,
  "brightness": 0,
  "blur": 0,
  "selected": false,
  "title": "le phénomène",
  "angular": { "widthDeg": 1.2, "heightDeg": 0.4 },
  "aim": { "azimuthDeg": 353.6, "altitudeDeg": 0.6 }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Champ</th><th>Sens</th></tr>
      <tr><td><code>kind</code></td><td><code>oval</code>, ou <code>polygon</code>, qui prend alors aussi <code>points</code> : <code>[{ x, y }]</code> en pixels depuis le coin haut gauche de <code>bounds</code>, couvrant sa largeur et sa hauteur, pour que le contour s'étire avec lui quand l'angle redimensionne la boîte. Quand <code>bounds</code> est omis (le cas courant : il est déduit de <code>aim</code> et <code>angular</code>), écrivez <code>points</code> en FRACTIONS de la boîte, de 0 à 1, et non en pixels</td></tr>
      <tr><td><code>title</code></td><td>Son nom, affiché au survol ; une chaîne, ou une par langue</td></tr>
      <tr><td><code>color</code></td><td>N'importe quelle couleur CSS</td></tr>
      <tr><td><code>angle</code></td><td>Son inclinaison, en radians autour de son propre centre, positive dans le sens horaire à l'écran</td></tr>
      <tr><td><code>transparency</code></td><td>De 0 opaque à 1 invisible</td></tr>
      <tr><td><code>haloScale</code></td><td>La lueur autour ; 0 pour aucune</td></tr>
      <tr><td><code>brightness</code></td><td>L'éblouissement : un voile, les aigrettes du diaphragme, un cœur saturé au blanc</td></tr>
      <tr><td><code>blur</code></td><td>À quel point le témoin a dit les contours indistincts</td></tr>
      <tr><td><code>angular</code></td><td>Sa taille apparente en degrés — voir plus bas</td></tr>
      <tr><td><code>aim</code></td><td>Où il était dans le ciel du témoin : la direction de son centre, <code>azimuthDeg</code> dans le sens horaire depuis le nord vrai et <code>altitudeDeg</code> au-dessus de l'horizon. Pas la direction où regardait le témoin, donnée par le <code>headingDeg</code> et le <code>pitchDeg</code> de la pose (voir <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.fr}</a>). D'une image clé à l'autre, il se déplace comme le font les choses : il ralentit avant de s'arrêter, prend de la vitesse en repartant, et se trouve toujours là où vous le dites aux instants que vous dites. Deux images clés à moins d'un dixième de seconde l'une de l'autre sont un saut, et le restent.</td></tr>
    </table>
    </div>
    <p><strong><code>aim</code> le place, <code>angular</code> le dimensionne.</strong>
      <code>bounds</code> est la projection des deux sur le canevas fixe de 640×360, au cap et au
      champ de la pose, à travers l'instrument de l'enregistrement ; il est recalculé au chargement, si
      bien qu'un fichier reste valable après un changement de canevas, de champ, d'instrument, ou de direction
      du regard. Si les pixels et les angles divergent, les angles gagnent : déplacer
      <code>bounds</code> dans un fichier ne fait rien tant que <code>aim</code> est là. Un fichier
      écrit à la main peut omettre <code>bounds</code> entièrement.</p>
    <p><code>timeline.order</code> est l'ordre de tracé de l'arrière vers l'avant,
      <code>timeline.groups</code> les groupes de formes, <code>{ id, title, members }</code> : un membre est le
      <code>sourceId</code> d'une forme ou l'<code>id</code> d'un autre groupe, si bien qu'un groupe peut contenir des groupes (un
      phénomène et ceux de ses feux qui clignotent ensemble) ; une forme ou un groupe est dans un groupe au plus, et un groupe a
      au moins 2 membres. Les deux sont facultatifs. Un groupe d'au moins trois lumières peut dire ce que le témoin a dit du ciel
      entre elles, <code>starsBetween</code> : <code>"none"</code> (aucune étoile ne se voyait entre elles) ou <code>"seen"</code>.
      La ligne du ciel de l'éditeur dit alors ce que cela vaut, d'après les étoiles passées entre les lumières jusqu'à ce que le
      témoin pouvait voir, une magnitude de moins pour un témoin qui regarde les lumières, et le lecteur le met sur une pastille
      du groupe Évaluation. Il se règle dans le formulaire des formes, « Étoiles entre ces lumières ».</p>
`
  }

  private es(): string {
    return `
    <h2>Lo que se vio</h2>
    <p><code>timeline.keyframes</code> es una lista de <code>{ t, shapes }</code>, con <code>t</code> en
      milisegundos desde el inicio. Cada forma lleva un <code>sourceId</code> — varias formas pueden
      compartir una línea de tiempo (el fenómeno, una llama que lo sigue, una segunda luz) — y una <code>shape</code>. <code>timeline.span</code>
      indica cuánto dura la observación, en milisegundos, cuando dura más que el último fotograma clave: un fenómeno que sale de la
      imagen antes de que acabe la película. Sin él, se considera que la línea de tiempo termina en su último fotograma clave y queda
      estirada sobre la duración declarada de la observación, de modo que todo lo que la grabación coloca avanza más despacio que la
      película superpuesta.</p>
    <pre data-json="timeline.keyframes.shapes.shape"><code>{
  "kind": "oval",
  "bounds": { "x": 0, "y": 0, "width": 0, "height": 0 },
  "color": "#39ff14",
  "angle": 0,
  "transparency": 0,
  "haloScale": 1.5,
  "brightness": 0,
  "blur": 0,
  "selected": false,
  "title": "el fenómeno",
  "angular": { "widthDeg": 1.2, "heightDeg": 0.4 },
  "aim": { "azimuthDeg": 353.6, "altitudeDeg": 0.6 }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significado</th></tr>
      <tr><td><code>kind</code></td><td><code>oval</code>, o <code>polygon</code>, que entonces también toma <code>points</code>: <code>[{ x, y }]</code> en píxeles desde la esquina superior izquierda de <code>bounds</code>, abarcando su anchura y su altura, para que el contorno se estire con ella cuando el ángulo redimensiona la caja. Cuando se omite <code>bounds</code> (el caso habitual: se deriva de <code>aim</code> y <code>angular</code>), escribir <code>points</code> como FRACCIONES de la caja, de 0 a 1, y no en píxeles</td></tr>
      <tr><td><code>title</code></td><td>Su nombre, mostrado al pasar el puntero por encima; una cadena, o una por idioma</td></tr>
      <tr><td><code>color</code></td><td>Cualquier color CSS</td></tr>
      <tr><td><code>angle</code></td><td>Su inclinación, en radianes alrededor de su propio centro, positiva en sentido horario en pantalla</td></tr>
      <tr><td><code>transparency</code></td><td>De 0 opaco a 1 invisible</td></tr>
      <tr><td><code>haloScale</code></td><td>El resplandor a su alrededor; 0 es ninguno</td></tr>
      <tr><td><code>brightness</code></td><td>Cuánto deslumbra: un velo, las puntas del diafragma, un núcleo saturado a blanco</td></tr>
      <tr><td><code>blur</code></td><td>Lo difusos que el testigo dijo que se veían los bordes</td></tr>
      <tr><td><code>angular</code></td><td>Su tamaño aparente en grados — véase más abajo</td></tr>
      <tr><td><code>aim</code></td><td>Dónde estaba en el cielo del testigo: la dirección de su centro, <code>azimuthDeg</code> en sentido horario desde el norte verdadero y <code>altitudeDeg</code> sobre el horizonte. No hacia dónde miraba el testigo, que es el <code>headingDeg</code> y el <code>pitchDeg</code> de la pose (véase <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.es}</a>). De un fotograma clave al siguiente se mueve como lo hacen las cosas: frena antes de detenerse, gana velocidad al partir y está siempre donde usted dice en los instantes que dice. Dos fotogramas clave a menos de una décima de segundo son un salto, y lo siguen siendo.</td></tr>
    </table>
    </div>
    <p><strong><code>aim</code> lo sitúa, <code>angular</code> lo dimensiona.</strong> <code>bounds</code>
      es la proyección de ambos sobre el lienzo fijo de 640×360 con el rumbo y el campo de visión de
      la pose, a través del propio instrumento de la grabación; se vuelve a derivar al cargar, así que
      un archivo sobrevive a un cambio de lienzo, de campo de visión, de instrumento, o de hacia dónde
      miraba el testigo. Si los píxeles y los ángulos llegan a discrepar, ganan los ángulos: mover
      <code>bounds</code> en un archivo no hace nada mientras <code>aim</code> esté ahí. Un archivo
      escrito a mano puede omitir <code>bounds</code> por completo.</p>
    <p><code>timeline.order</code> es el orden de pintado de atrás hacia delante, <code>timeline.groups</code> los
      grupos de formas, <code>{ id, title, members }</code>: un miembro es el <code>sourceId</code> de una forma o el
      <code>id</code> de otro grupo, de modo que un grupo puede contener grupos (un fenómeno y aquellas de sus luces que parpadean
      juntas); una forma o un grupo está en un grupo como mucho, y un grupo tiene al menos 2 miembros. Ambos opcionales. Un grupo de tres luces o más puede decir lo que el testigo dijo del
      cielo entre ellas, <code>starsBetween</code>: <code>"none"</code> (no se veía ninguna estrella entre ellas) o <code>"seen"</code>.
      La línea del cielo del editor dice entonces lo que vale, según las estrellas que pasaron entre las luces hasta lo que el
      testigo podía ver, una magnitud menos para un testigo que mira las luces, y el lector lo pone en una etiqueta del grupo
      Evaluación. Se ajusta en el formulario de las formas, «Estrellas entre estas luces».</p>
`
  }

  private it(): string {
    return `
    <h2>Ciò che è stato visto</h2>
    <p><code>timeline.keyframes</code> è un elenco di <code>{ t, shapes }</code>, con <code>t</code> in
      millisecondi dall'inizio. Ogni forma porta un <code>sourceId</code> — più forme possono
      condividere una linea temporale (il fenomeno, una fiamma che lo segue, una seconda luce) — e una <code>shape</code>. <code>timeline.span</code>
      indica quanto dura l'osservazione, in millisecondi, quando dura più dell'ultimo fotogramma chiave: un fenomeno che lascia
      l'immagine prima della fine del film. Senza di esso la linea temporale si considera finita al suo ultimo fotogramma chiave ed è
      allungata sulla durata dichiarata dell'osservazione, così che tutto ciò che la registrazione colloca avanza più lentamente del
      film sovrapposto.</p>
    <pre data-json="timeline.keyframes.shapes.shape"><code>{
  "kind": "oval",
  "bounds": { "x": 0, "y": 0, "width": 0, "height": 0 },
  "color": "#39ff14",
  "angle": 0,
  "transparency": 0,
  "haloScale": 1.5,
  "brightness": 0,
  "blur": 0,
  "selected": false,
  "title": "il fenomeno",
  "angular": { "widthDeg": 1.2, "heightDeg": 0.4 },
  "aim": { "azimuthDeg": 353.6, "altitudeDeg": 0.6 }
}</code></pre>
    <div class="table-scroll">
    <table>
      <tr><th>Campo</th><th>Significato</th></tr>
      <tr><td><code>kind</code></td><td><code>oval</code>, oppure <code>polygon</code>, che allora prende anche <code>points</code>: <code>[{ x, y }]</code> in pixel dall'angolo in alto a sinistra di <code>bounds</code>, estesi sulla sua larghezza e altezza, così che il contorno si allunghi con esso quando l'angolo ridimensiona il riquadro. Quando <code>bounds</code> è omesso (il caso comune: è derivato da <code>aim</code> e <code>angular</code>), scrivere <code>points</code> come FRAZIONI del riquadro, da 0 a 1, e non in pixel</td></tr>
      <tr><td><code>title</code></td><td>Il suo nome, mostrato quando il puntatore ci passa sopra; una stringa, o una per lingua</td></tr>
      <tr><td><code>color</code></td><td>Qualsiasi colore CSS</td></tr>
      <tr><td><code>angle</code></td><td>La sua inclinazione, in radianti attorno al proprio centro, positiva in senso orario sullo schermo</td></tr>
      <tr><td><code>transparency</code></td><td>Da 0 opaco a 1 invisibile</td></tr>
      <tr><td><code>haloScale</code></td><td>Il bagliore intorno; 0 per nessuno</td></tr>
      <tr><td><code>brightness</code></td><td>Quanto abbaglia: un velo, le punte del diaframma, un nucleo saturato al bianco</td></tr>
      <tr><td><code>blur</code></td><td>Quanto indistinti il testimone ha detto che apparivano i bordi</td></tr>
      <tr><td><code>angular</code></td><td>La sua dimensione apparente in gradi — vedi sotto</td></tr>
      <tr><td><code>aim</code></td><td>Dove si trovava nel cielo del testimone: la direzione del suo centro, <code>azimuthDeg</code> in senso orario dal nord vero e <code>altitudeDeg</code> sopra l'orizzonte. Non la direzione in cui guardava il testimone, che è l'<code>headingDeg</code> e il <code>pitchDeg</code> della posa (vedi <a href="/docs/format/context/#everything-around-it">${DocsFormatContextPage.TITLE.it}</a>). Da un fotogramma chiave all'altro si muove come fanno le cose: rallenta prima di fermarsi, prende velocità ripartendo, ed è sempre dove dite voi negli istanti che dite. Due fotogrammi chiave a meno di un decimo di secondo sono un salto, e tale resta.</td></tr>
    </table>
    </div>
    <p><strong><code>aim</code> lo colloca, <code>angular</code> lo dimensiona.</strong> <code>bounds</code>
      è la proiezione di entrambi sulla tela fissa di 640×360 con la direzione e il campo visivo della
      posa, attraverso lo strumento della registrazione stessa; viene ricavato di nuovo al caricamento, così
      un file sopravvive a un cambiamento di tela, di campo visivo, di strumento, o di dove guardava
      il testimone. Se i pixel e gli angoli dovessero divergere, vincono gli angoli: spostare
      <code>bounds</code> in un file non ha effetto finché c'è <code>aim</code>. Un file scritto a mano
      può omettere <code>bounds</code> del tutto.</p>
    <p><code>timeline.order</code> è l'ordine di disegno da dietro in avanti, <code>timeline.groups</code> i
      gruppi di forme, <code>{ id, title, members }</code>: un membro è il <code>sourceId</code> di una forma o l'<code>id</code>
      di un altro gruppo, così che un gruppo può contenere gruppi (un fenomeno e quelle delle sue luci che lampeggiano insieme);
      una forma o un gruppo è in un gruppo al massimo, e un gruppo ha almeno 2 membri. Entrambi facoltativi. Un gruppo di tre luci o più può dire ciò che il testimone ha detto del
      cielo tra loro, <code>starsBetween</code>: <code>"none"</code> (nessuna stella si vedeva tra loro) o <code>"seen"</code>.
      La riga del cielo dell'editor dice allora quanto vale, dalle stelle passate tra le luci fino a ciò che il testimone poteva
      vedere, una magnitudine in meno per un testimone che guarda le luci, e il lettore lo mette su un'etichetta del gruppo
      Valutazione. Si imposta nel modulo delle forme, «Stelle tra queste luci».</p>
`
  }
}
