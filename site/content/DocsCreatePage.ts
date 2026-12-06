import { DocsSection } from "./DocsSection.js"
import { FormatVersion } from "../../src/engine/persistence/FormatVersion.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"
import { DocsSourcesPage } from "./DocsSourcesPage.js"

/**
 * "How do I make one?" — the editor, an AI assistant working from the case file, or the file
 * written by hand.
 *
 * The assistant is here because it is how every published demo was actually made: the documents of
 * a case handed to a language model, which wrote the file, then a few rounds of corrections. An
 * outsider given only a GEIPAN file and the public docs did the same for Maffliers (2026-09-28);
 * what they stumbled on was fixed in the format page and the loader, and the method they followed
 * is what the section below asks for.
 *
 * The file's own reference is DocsFormatPage: every other page talks about that file too (the
 * player takes one, the components read one, sharing is sending one), and a format described
 * halfway down the page about making one could only be linked to as "scroll down".
 */
export class DocsCreatePage extends DocsSection {

  readonly meta: PageMeta = {
    slug: "docs/create",
    navLabel: {
      en: "Creating a sighting",
      fr: "Créer une observation",
      es: "Crear una observación",
      it: "Creare un'osservazione"
    },
    title: {
      en: "Create a sighting",
      fr: "Créer une observation",
      es: "Crear una observación",
      it: "Creare un'osservazione"
    },
    description: {
      en: "Three ways to make a recording: in the editor, with an AI assistant working from the "
        + "case documents, or by writing the file yourself, whose format has its own page.",
      fr: "Trois façons de faire un enregistrement : dans l'éditeur, avec un assistant IA qui "
        + "travaille sur les documents du dossier, ou en écrivant le fichier vous-même, dont le format "
        + "a sa propre page.",
      es: "Tres maneras de hacer una grabación: en el editor, con un asistente de IA que trabaja a "
        + "partir de los documentos del caso, o escribiendo tú mismo el archivo, cuyo formato "
        + "tiene su propia página.",
      it: "Tre modi per fare una registrazione: nell'editor, con un assistente IA che lavora sui "
        + "documenti del caso, o scrivendo tu stesso il file, il cui formato ha una pagina "
        + "a sé."
    },
    asideFromNav: true
  }

  private readonly lede: Said<string> = {
    en: "Draw it in the editor, have an AI assistant write it from the case file, or write it "
      + "yourself. All three produce the same thing: one JSON file that is yours, and that anybody "
      + "can replay.",
    fr: "Dessinez-la dans l'éditeur, faites-la écrire par un assistant IA à partir du dossier, ou "
      + "écrivez-la vous-même. Les trois produisent la même chose : un fichier JSON qui est le "
      + "vôtre, et que n'importe qui peut rejouer.",
    es: "Dibújala en el editor, haz que un asistente de IA la escriba a partir del expediente, o "
      + "escríbela tú mismo. Las tres dan lo mismo: un archivo JSON que es tuyo, y que cualquiera "
      + "puede volver a reproducir.",
    it: "Disegnala nell'editor, falla scrivere a un assistente IA a partire dal fascicolo, o "
      + "scrivila tu stesso. Tutti e tre producono la stessa cosa: un file JSON che è tuo, e "
      + "che chiunque può riprodurre."
  }

  render(language: SiteLanguage): string {
    // The one source that is about making an observation, and not about replaying it: the drafting panel and the classification.
    return this.hero(language, this.meta.title, this.lede) + ({ en: () => this.en(), fr: () => this.fr(), es: () => this.es(), it: () => this.it() })[language]()
      + new DocsSourcesPage().section(language, ["drafting"], false)
  }

  private en(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
    <h2>1. In the editor</h2>
    <p>The ordinary way, and the one to use unless you have a reason not to. Draw what was seen, say
      when and where, record how it moved — and the sky, the weather and the ground are looked up
      for you rather than remembered.</p>
    <p class="doc-try-actions">
      <a class="btn btn-primary" href="/edit/">Open the editor</a>
      <a class="btn" href="/edit/#manual">Read the manual</a>
    </p>
    <p>It ends with <strong>Save</strong>, which hands you a file. That file is the whole
      recording: there is no account and nothing kept here. Put it somewhere with a public address
      and it is ready to <a href="/docs/share/">share</a>.</p>
    <p>Already have one and want to change it? The editor opens on an existing recording — the
      <q>?</q> panel of every published reconstruction carries the link that does it.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>2. With an AI assistant, from the case file</h2>
    <p>When a case already has its documents (a report, a questionnaire, a statement, sketches,
      photos of the place, a map), the quickest way is often to hand them to an AI assistant that
      can read PDFs and images and run a little code, point it at this documentation, and have it
      write the file. It reads the account, measures the drawings, computes directions from the map,
      looks up what can be looked up, and writes what it found in the format. You then look at the
      result, and tell it what is wrong.</p>
    <p>The assistant knows nothing about the case but what you give it, and nothing about the
      format but what these pages say. So ask it for the discipline an investigator would keep:</p>
    <pre class="doc-prompt"><code>Here are the documents of a sighting case. Build a UFO@home recording
of what the witness saw: the JSON file described at
https://ufoathome.org/docs/format/ , checked against
${FormatVersion.schemaUrl("sighting")} .

- State only what the documents support. Write each value you worked
  out as {"value": ..., "basis": "derived", "rationale": "..."} and
  each value you had to choose as "basis": "assumed".
- The phenomenon is angles only: its direction (aim) and apparent size
  (angular) at each moment. Metres the witness gave go in
  "interpretation", never in the shapes.
- One recording per witness. When there are several, also write the
  case file that lists them (see "Several witnesses: the case").
- Take people, vehicles, trees and buildings from the catalogue at
  https://ufoathome.org/models/index.json , by id: never invent a model.
- Say in "summary", in a sentence or two, what the case is about.
- List the contradictions between the documents, and the questions to
  put back to the witness or the investigator.</code></pre>
    <p>Two more things worth telling it. What the player works out by itself from the date and the place (the sky, the planets, the Moon and eclipses, the satellites, the relief and the imagery) is not to be written into the file: the page <a href="/docs/format/sources/">Sources and choices</a> lists what is read and from where, and what the file has to bring is only what the documents say. And the models are chosen from the <a href="/models/index.json">catalogue</a> by <code>id</code>, which also says which settings each one offers (<code>modelParameters</code>): a person is never drawn as a built-in shape.</p>
    <p>Or install the <strong>UFO@home skill</strong> in your assistant: the same instructions,
      with the method, the format's rules, the schema, an example and a validator that needs only
      Python, so you only have to hand it the documents.
      <a href="/skill/ufoathome-recording.zip">Download the skill</a> (a zip to add to Claude's
      skills, or to unpack in <code>~/.claude/skills/</code> for Claude Code), or
      <a href="/skill/SKILL.md">read it first</a>.</p>
    <p>Then check what it wrote, the way you would check a colleague's work:</p>
    <ul>
      <li><strong>Play it.</strong> Open it in <a href="/play/">the player</a>, from your computer
        with the photos it names. Is the phenomenon where the drawings put it, against the right
        trees, at the right height above the horizon? Say what is off, and have it corrected.
        When the assistant writes the files on your computer (Claude Code, for instance), open them
        together with <em>Open</em> in <a href="/app/">the app</a>, in Chrome or Edge: each time it
        writes them again, the reader reads them again by itself, at the moment you were looking
        at, with nothing to open again.</li>
      <li><strong>Read the <a href="/docs/format/#basis"><code>assumed</code></a> values.</strong> They are the list of what nobody
        said. Each is a question for the witness, or a place where the reconstruction stands on a
        guess.</li>
      <li><strong>Finish in <a href="/edit/">the editor</a></strong> what is easier to do with a mouse than with a
        sentence: moving a building by a few metres, nudging a direction until it sits on the
        photo.</li>
      <li><strong>Show it to the witness.</strong> The only test that counts is whether they
        recognise what they saw.</li>
    </ul>
    <p>The editor can also do this itself, with the same skill: in the <em>Summary</em> tab, type
      the account, attach the documents of the case (PDF, text, images) or give the address of the
      page that holds it (a case published online: the model reads it and the documents it links
      to), say in the note for the
      assistant what it should know about them, and choose what drafts it (today Claude, with your
      own API key and the model of your choice). The editor checks the file against the schema,
      sends it back to the model until it holds, then fills in the recording, each value marked
      stated, derived or assumed. Neither the documents nor the note are saved, and nothing is sent
      anywhere but to that model.</p>
    <p class="small">A witness's account is personal data. Before handing documents to an online assistant,
      remove what identifies the witness unless they agreed to it, and check what the service
      keeps. And an assistant can be wrong with confidence: the file is only as good as the
      documents behind it and the checking after it.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>3. By hand, or from your own archive</h2>
    <p>A recording is a file with a documented shape, so nothing stops you writing one in a text
      editor, or generating a thousand from a database you already have: it is exactly what the
      editor itself writes.</p>
  </div>
</section>
<section class="band">
  <div class="wrap prose-wide">
    <p>Everything the editor writes, field by field, with a whole file to type in and the demos
      worth reading, is on its own page: <a href="/docs/format/">the sighting file</a>.</p>
    <p class="doc-try-actions"><a class="btn btn-primary" href="/docs/format/">Read the format</a></p>
  </div>
</section>
`
  }

  private fr(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
    <h2>1. Dans l'éditeur</h2>
    <p>La voie ordinaire, et celle à prendre sauf raison contraire. Dessinez ce qui a été vu, dites
      quand et où, enregistrez le mouvement. Le ciel, la météo et le terrain sont alors retrouvés pour vous,
      au lieu d'être laissés à la mémoire.</p>
    <p class="doc-try-actions">
      <a class="btn btn-primary" href="/edit/">Ouvrir l'éditeur</a>
      <a class="btn" href="/edit/#manual">Lire le manuel</a>
    </p>
    <p>Cela se termine par <strong>Sauver</strong>, qui vous remet un fichier. Ce fichier est
      l'enregistrement complet : il n'y a pas de compte, et rien n'est conservé ici. Posez-le
      quelque part avec une adresse publique et il est prêt à <a href="/docs/share/">partager</a>.</p>
    <p>Vous en avez déjà un et voulez le modifier ? L'éditeur peut ouvrir un enregistrement
      existant : le lien pour cela se trouve dans le panneau <q>?</q> de chaque reconstitution publiée.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>2. Avec un assistant IA, à partir du dossier</h2>
    <p>Quand un dossier a déjà ses documents (un rapport, un questionnaire, un procès-verbal, des
      croquis, des photos des lieux, une carte), le plus rapide est souvent de les confier à un
      assistant IA capable de lire des PDF et des images et d'exécuter un peu de code, de lui
      indiquer cette documentation, et de lui faire écrire le fichier. Il lit le récit, mesure les
      dessins, calcule des directions sur la carte, cherche ce qui peut l'être, et écrit ce qu'il a
      trouvé dans le format. Vous regardez ensuite le résultat, et lui dites ce qui ne va pas.</p>
    <p>L'assistant ne sait du dossier que ce que vous lui donnez, et du format que ce que disent ces
      pages. Demandez-lui donc la discipline que garderait un enquêteur :</p>
    <pre class="doc-prompt"><code>Voici les documents d'un dossier d'observation. Construis un enregistrement
UFO@home de ce que le témoin a vu : le fichier JSON décrit sur
https://ufoathome.org/docs/format/ , vérifié avec
${FormatVersion.schemaUrl("sighting")} .

- N'énonce que ce que les documents appuient. Écris chaque valeur que
  tu as calculée sous la forme {"value": ..., "basis": "derived",
  "rationale": "..."} et chaque valeur que tu as dû choisir avec
  "basis": "assumed".
- Le phénomène n'est décrit que par des angles : sa direction (aim) et
  sa taille apparente (angular) à chaque instant. Les mètres donnés par
  le témoin vont dans "interpretation", jamais dans les formes.
- Un enregistrement par témoin. S'il y en a plusieurs, écris aussi
  le fichier de dossier qui les liste (voir « Plusieurs témoins :
  le dossier »).
- Prends les personnes, véhicules, arbres et bâtiments dans le catalogue
  https://ufoathome.org/models/index.json , par id : n'invente jamais
  un modèle.
- Dis dans "summary", en une phrase ou deux, de quoi parle le dossier.
- Liste les contradictions entre les documents, et les questions à
  reposer au témoin ou à l'enquêteur.</code></pre>
    <p>Deux choses encore à lui dire. Ce que le lecteur calcule de lui-même d'après la date et le lieu (le ciel, les planètes, la Lune et les éclipses, les satellites, le relief et l'imagerie) ne s'écrit pas dans le fichier : la page <a href="/docs/format/sources/">Sources et choix</a> liste ce qui est lu et d'où, et le fichier n'a à apporter que ce que disent les documents. Et les modèles se choisissent dans le <a href="/models/index.json">catalogue</a> par leur <code>id</code>, qui dit aussi quels réglages chacun offre (<code>modelParameters</code>) : une personne n'est jamais dessinée avec une des formes de base.</p>
    <p>Ou installez le <strong>skill UFO@home</strong> dans votre assistant : les mêmes consignes,
      avec la méthode, les règles du format, le schéma, un exemple et un validateur qui ne demande
      que Python, si bien qu'il ne reste qu'à lui confier les documents.
      <a href="/skill/ufoathome-recording.zip">Télécharger le skill</a> (un zip à ajouter aux
      skills de Claude, ou à décompresser dans <code>~/.claude/skills/</code> pour Claude Code), ou
      <a href="/skill/SKILL.md">le lire d'abord</a>.</p>
    <p>Puis vérifiez ce qu'il a écrit, comme vous vérifieriez le travail d'un collègue :</p>
    <ul>
      <li><strong>Rejouez-le.</strong> Ouvrez-le dans <a href="/play/">le lecteur</a>, depuis votre
        ordinateur avec les photos qu'il nomme. Le phénomène est-il là où les dessins le mettent,
        devant les bons arbres, à la bonne hauteur au-dessus de l'horizon ? Dites ce qui cloche, et
        faites-le corriger. Quand l'assistant écrit les fichiers sur votre ordinateur (Claude Code,
        par exemple), ouvrez-les ensemble avec <em>Ouvrir</em> dans <a href="/app/">l'application</a>,
        sous Chrome ou Edge : chaque fois qu'il les réécrit, le lecteur les relit de lui-même, à
        l'instant que vous regardiez, sans rien rouvrir.</li>
      <li><strong>Lisez les valeurs <a href="/docs/format/#basis"><code>assumed</code></a>.</strong> C'est la liste de ce que
        personne n'a dit. Chacune est une question pour le témoin, ou un endroit où la
        reconstitution repose sur une supposition.</li>
      <li><strong>Terminez dans <a href="/edit/">l'éditeur</a></strong> ce qui se fait mieux à la souris qu'avec une
        phrase : déplacer un bâtiment de quelques mètres, ajuster une direction jusqu'à ce qu'elle
        tombe sur la photo.</li>
      <li><strong>Montrez-le au témoin.</strong> Le seul test qui compte est qu'il reconnaisse
        ce qu'il a vu.</li>
    </ul>
    <p>L'éditeur peut aussi le faire lui-même, avec le même skill : dans l'onglet
      <em>Résumé</em>, tapez le récit, joignez les pièces du dossier (PDF, texte, images) ou donnez
      l'adresse de la page qui le présente (un cas publié en ligne : le modèle la lit, avec les
      documents vers lesquels elle renvoie), dites
      dans la note pour l'assistant ce qu'il doit en savoir, et choisissez le service qui rédigera
      (aujourd'hui Claude, avec votre propre clé d'API et le modèle de votre choix). L'éditeur
      vérifie le fichier d'après le schéma, le renvoie au modèle tant qu'il ne le respecte pas, puis
      remplit l'enregistrement, chaque valeur marquée dite, déduite ou supposée. Ni les pièces ni la
      note ne sont enregistrées, et rien n'est envoyé à qui que ce soit d'autre que ce modèle.</p>
    <p class="small">Un témoignage est une donnée personnelle. Avant de confier des documents à un
      assistant en ligne, retirez ce qui identifie le témoin s'il n'y a pas consenti, et
      vérifiez ce que le service conserve. Et un assistant peut se tromper avec assurance : le
      fichier ne vaut que par les documents qui le fondent et la vérification qui le suit.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>3. À la main, ou depuis vos propres archives</h2>
    <p>Un enregistrement est un fichier dont la forme est documentée, et c'est exactement ce que
      l'éditeur écrit. Rien ne vous empêche donc d'en écrire un dans un éditeur de texte, ou d'en
      générer mille à partir d'une base de données que vous avez déjà.</p>
  </div>
</section>
<section class="band">
  <div class="wrap prose-wide">
    <p>Tout ce que l'éditeur écrit, champ par champ, avec un exemple de fichier complet et des
      démos à étudier, est décrit sur une page à part : <a href="/docs/format/">le fichier d'observation</a>.</p>
    <p class="doc-try-actions"><a class="btn btn-primary" href="/docs/format/">Lire le format</a></p>
  </div>
</section>
`
  }

  private es(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
    <h2>1. En el editor</h2>
    <p>La vía habitual, y la que conviene usar salvo que tengas una razón para no hacerlo. Dibuja lo
      que se vio, di cuándo y dónde, registra cómo se movió — y el cielo, el tiempo y el terreno se
      consultan por ti en lugar de recordarse.</p>
    <p class="doc-try-actions">
      <a class="btn btn-primary" href="/edit/">Abrir el editor</a>
      <a class="btn" href="/edit/#manual">Leer el manual</a>
    </p>
    <p>Termina con <strong>Guardar</strong>, que te entrega un archivo. Ese archivo es la grabación
      completa: no hay cuenta y aquí no se guarda nada. Ponlo en algún lugar con una dirección
      pública y estará listo para <a href="/docs/share/">compartir</a>.</p>
    <p>¿Ya tienes una y quieres cambiarla? El editor se abre con una grabación existente — el panel
      <q>?</q> de cada reconstrucción publicada lleva el enlace que lo hace.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>2. Con un asistente de IA, a partir del expediente</h2>
    <p>Cuando un caso ya tiene sus documentos (un informe, un cuestionario, una declaración, bocetos,
      fotos del lugar, un mapa), lo más rápido suele ser dárselos a un asistente de IA capaz de leer
      PDF e imágenes y de ejecutar un poco de código, indicarle esta documentación y hacer que escriba
      el archivo. Lee el relato, mide los dibujos, calcula direcciones sobre el mapa, consulta lo que
      se puede consultar y escribe lo que encontró en el formato. Después tú miras el resultado y le
      dices lo que está mal.</p>
    <p>El asistente no sabe del caso más que lo que tú le das, ni del formato más que lo que dicen
      estas páginas. Así que pídele la disciplina que mantendría un investigador:</p>
    <pre class="doc-prompt"><code>Aquí están los documentos de un caso de avistamiento. Construye una
grabación UFO@home de lo que vio el testigo: el archivo JSON descrito
en https://ufoathome.org/docs/format/ , verificado con
${FormatVersion.schemaUrl("sighting")} .

- Indica solo lo que los documentos respaldan. Escribe cada valor que
  hayas calculado como {"value": ..., "basis": "derived", "rationale":
  "..."} y cada valor que hayas tenido que elegir con "basis": "assumed".
- El fenómeno son solo ángulos: su dirección (aim) y su tamaño aparente
  (angular) en cada momento. Los metros que dio el testigo van en
  "interpretation", nunca en las formas.
- Una grabación por testigo. Cuando hay varios, escribe también el
  archivo del caso que los enumera (véase «Varios testigos: el
  caso»).
- Toma las personas, vehículos, árboles y edificios del catálogo
  https://ufoathome.org/models/index.json , por id: nunca inventes
  un modelo.
- Di en "summary", en una o dos frases, de qué trata el caso.
- Enumera las contradicciones entre los documentos, y las preguntas que
  hay que volver a plantear al testigo o al investigador.</code></pre>
    <p>Dos cosas más que conviene decirle. Lo que el reproductor calcula por sí mismo a partir de la fecha y el lugar (el cielo, los planetas, la Luna y los eclipses, los satélites, el relieve y las imágenes) no se escribe en el archivo: la página <a href="/docs/format/sources/">Fuentes y decisiones</a> enumera lo que se lee y de dónde, y el archivo solo tiene que aportar lo que dicen los documentos. Y los modelos se eligen del <a href="/models/index.json">catálogo</a> por su <code>id</code>, que dice también qué ajustes ofrece cada uno (<code>modelParameters</code>): una persona nunca se dibuja como forma integrada.</p>
    <p>O instala la <strong>skill de UFO@home</strong> en tu asistente: las mismas instrucciones,
      con el método, las reglas del formato, el esquema, un ejemplo y un validador que solo necesita
      Python, de modo que solo tengas que darle los documentos.
      <a href="/skill/ufoathome-recording.zip">Descargar la skill</a> (un zip que añadir a las
      skills de Claude, o que descomprimir en <code>~/.claude/skills/</code> para Claude Code), o
      <a href="/skill/SKILL.md">leerla primero</a>.</p>
    <p>Después comprueba lo que escribió, como comprobarías el trabajo de un colega:</p>
    <ul>
      <li><strong>Reprodúcela.</strong> Ábrela en <a href="/play/">el reproductor</a>, desde tu
        ordenador con las fotos que nombra. ¿Está el fenómeno donde lo sitúan los dibujos, delante de
        los árboles correctos, a la altura correcta sobre el horizonte? Di lo que no encaja, y haz
        que lo corrija. Cuando el asistente escribe los archivos en tu ordenador (Claude Code, por
        ejemplo), ábrelos juntos con <em>Abrir</em> en <a href="/app/">la aplicación</a>, en Chrome o
        Edge: cada vez que los vuelve a escribir, el reproductor los vuelve a leer solo, en el
        instante que mirabas, sin nada que volver a abrir.</li>
      <li><strong>Lee los valores <a href="/docs/format/#basis"><code>assumed</code></a>.</strong> Son la lista de lo que nadie dijo.
        Cada uno es una pregunta para el testigo, o un punto donde la reconstrucción se apoya en
        una suposición.</li>
      <li><strong>Termina en <a href="/edit/">el editor</a></strong> lo que es más fácil hacer con un ratón que con una
        frase: desplazar un edificio unos metros, ajustar una dirección hasta que quede sobre la
        foto.</li>
      <li><strong>Enséñasela al testigo.</strong> La única prueba que cuenta es si reconoce lo que
        vio.</li>
    </ul>
    <p>El editor también puede hacerlo por sí mismo, con la misma skill: en la pestaña
      <em>Resumen</em>, escribe el relato, adjunta los documentos del caso (PDF, texto, imágenes)
      o da la dirección de la página que lo presenta (un caso publicado en línea: el modelo la lee,
      con los documentos a los que enlaza),
      di en la nota para el asistente lo que debe saber de ellos y elige qué lo redacta (hoy
      Claude, con tu propia clave de API y el modelo que prefieras). El editor comprueba el archivo
      con el esquema, se lo devuelve al modelo mientras no lo cumpla y luego rellena la grabación,
      cada valor marcado como declarado, deducido o supuesto. Ni los documentos ni la nota se guardan, y
      no se envía nada a nadie más que a ese modelo.</p>
    <p class="small">Un relato es un dato personal. Antes de dar documentos a un asistente en línea,
      quita lo que identifica al testigo salvo que haya dado su consentimiento, y comprueba qué
      conserva el servicio. Y un asistente puede equivocarse con aplomo: el archivo solo vale lo que
      valen los documentos en que se basa y la comprobación posterior.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>3. A mano, o desde tu propio archivo</h2>
    <p>Una grabación es un archivo de forma documentada, así que nada te impide escribir una en un
      editor de texto, o generar mil desde una base de datos que ya tengas: es exactamente lo que
      escribe el propio editor.</p>
  </div>
</section>
<section class="band">
  <div class="wrap prose-wide">
    <p>Todo lo que escribe el editor, campo por campo, con un archivo completo para escribir y las
      demos que vale la pena leer, está en su propia página: <a href="/docs/format/">el archivo de avistamiento</a>.</p>
    <p class="doc-try-actions"><a class="btn btn-primary" href="/docs/format/">Leer el formato</a></p>
  </div>
</section>
`
  }

  private it(): string {
    return `
<section class="band">
  <div class="wrap prose-wide">
    <h2>1. Nell'editor</h2>
    <p>La via ordinaria, e quella da usare a meno di avere un motivo per non farlo. Disegna ciò che è
      stato visto, di' quando e dove, registra come si è mosso — e il cielo, il meteo e il terreno
      vengono ricavati per te invece che ricordati.</p>
    <p class="doc-try-actions">
      <a class="btn btn-primary" href="/edit/">Apri l'editor</a>
      <a class="btn" href="/edit/#manual">Leggi il manuale</a>
    </p>
    <p>Si conclude con <strong>Salva</strong>, che ti consegna un file. Quel file è l'intera
      registrazione: non c'è alcun account e qui non si conserva nulla. Mettilo da qualche parte con
      un indirizzo pubblico ed è pronto da <a href="/docs/share/">condividere</a>.</p>
    <p>Ne hai già una e vuoi modificarla? L'editor si apre su una registrazione esistente — il
      pannello <q>?</q> di ogni ricostruzione pubblicata contiene il link che lo fa.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>2. Con un assistente IA, a partire dal fascicolo</h2>
    <p>Quando un caso ha già i suoi documenti (un rapporto, un questionario, una dichiarazione,
      schizzi, foto del luogo, una mappa), la via più rapida è spesso affidarli a un assistente IA in
      grado di leggere PDF e immagini e di eseguire un po' di codice, indicargli questa
      documentazione e fargli scrivere il file. Legge il resoconto, misura i disegni, calcola le
      direzioni dalla mappa, ricava ciò che si può ricavare e scrive ciò che ha trovato nel formato.
      Poi tu guardi il risultato, e gli dici che cosa non va.</p>
    <p>L'assistente non sa del caso se non ciò che gli dai, né del formato se non ciò che dicono
      queste pagine. Chiedigli quindi la disciplina che manterrebbe un investigatore:</p>
    <pre class="doc-prompt"><code>Ecco i documenti di un caso di avvistamento. Costruisci una
registrazione UFO@home di ciò che il testimone ha visto: il file JSON
descritto su https://ufoathome.org/docs/format/ , verificato con
${FormatVersion.schemaUrl("sighting")} .

- Indica solo ciò che i documenti sostengono. Scrivi ogni valore che hai
  calcolato come {"value": ..., "basis": "derived", "rationale": "..."}
  e ogni valore che hai dovuto scegliere con "basis": "assumed".
- Il fenomeno è fatto solo di angoli: la sua direzione (aim) e la sua
  dimensione apparente (angular) in ogni istante. I metri indicati
  dal testimone vanno in "interpretation", mai nelle forme.
- Una registrazione per testimone. Quando ce ne sono più d'uno, scrivi
  anche il file del caso che li elenca (vedi «Più testimoni: il
  caso»).
- Prendi persone, veicoli, alberi ed edifici dal catalogo
  https://ufoathome.org/models/index.json , per id: non inventare mai
  un modello.
- Di' in "summary", in una o due frasi, di che cosa tratta il caso.
- Elenca le contraddizioni tra i documenti, e le domande da riproporre
  al testimone o all'investigatore.</code></pre>
    <p>Altre due cose da dirgli. Ciò che il lettore calcola da sé a partire dalla data e dal luogo (il cielo, i pianeti, la Luna e le eclissi, i satelliti, il rilievo e le immagini) non si scrive nel file: la pagina <a href="/docs/format/sources/">Fonti e scelte</a> elenca ciò che è letto e da dove, e il file deve portare solo ciò che dicono i documenti. E i modelli si scelgono dal <a href="/models/index.json">catalogo</a> per <code>id</code>, che dice anche quali impostazioni offre ciascuno (<code>modelParameters</code>): una persona non è mai disegnata come forma integrata.</p>
    <p>Oppure installa la <strong>skill di UFO@home</strong> nel tuo assistente: le stesse
      istruzioni, con il metodo, le regole del formato, lo schema, un esempio e un validatore che
      richiede solo Python, così che non resti che affidargli i documenti.
      <a href="/skill/ufoathome-recording.zip">Scarica la skill</a> (uno zip da aggiungere alle
      skill di Claude, o da decomprimere in <code>~/.claude/skills/</code> per Claude Code), oppure
      <a href="/skill/SKILL.md">leggila prima</a>.</p>
    <p>Poi controlla ciò che ha scritto, come controlleresti il lavoro di un collega:</p>
    <ul>
      <li><strong>Riproducila.</strong> Aprila nel <a href="/play/">lettore</a>, dal tuo computer
        con le foto che nomina. Il fenomeno è dove lo mettono i disegni, davanti agli alberi giusti,
        alla giusta altezza sopra l'orizzonte? Di' che cosa non torna, e fallo correggere. Quando
        l'assistente scrive i file sul tuo computer (Claude Code, per esempio), aprili insieme con
        <em>Apri</em> nell'<a href="/app/">applicazione</a>, in Chrome o Edge: ogni volta che li
        riscrive, il lettore li rilegge da solo, all'istante che guardavi, senza riaprire nulla.</li>
      <li><strong>Leggi i valori <a href="/docs/format/#basis"><code>assumed</code></a>.</strong> Sono l'elenco di ciò che nessuno ha
        detto. Ognuno è una domanda per il testimone, o un punto in cui la ricostruzione poggia su
        un'ipotesi.</li>
      <li><strong>Completa nell'<a href="/edit/">editor</a></strong> ciò che è più facile fare con il mouse che con una
        frase: spostare un edificio di qualche metro, ritoccare una direzione finché non cade sulla
        foto.</li>
      <li><strong>Mostrala al testimone.</strong> L'unica prova che conta è se riconosce ciò che
        ha visto.</li>
    </ul>
    <p>L'editor può anche farlo da sé, con la stessa skill: nella scheda <em>Riepilogo</em>,
      scrivi il resoconto, allega i documenti del caso (PDF, testo, immagini) o indica l'indirizzo
      della pagina che lo presenta (un caso pubblicato online: il modello la legge, con i documenti
      a cui rimanda), di' nella nota
      per l'assistente ciò che deve saperne e scegli che cosa lo redige (oggi Claude, con la
      tua chiave API e il modello che preferisci). L'editor verifica il file con lo schema, lo
      rimanda al modello finché non lo rispetta, poi compila la registrazione, ogni valore segnato
      come dichiarato, dedotto o supposto. Né i documenti né la nota vengono salvati, e nulla viene
      inviato ad altri che a quel modello.</p>
    <p class="small">Un resoconto è un dato personale. Prima di affidare documenti a un assistente
      online, togli ciò che identifica il testimone a meno che non abbia acconsentito, e verifica
      che cosa conserva il servizio. E un assistente può sbagliare con sicurezza: il file vale quanto
      i documenti su cui si basa e la verifica che lo segue.</p>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>3. A mano, o dal tuo archivio</h2>
    <p>Una registrazione è un file dalla forma documentata, quindi nulla ti impedisce di scriverne una
      in un editor di testo, o di generarne mille da un database che hai già: è esattamente ciò che
      scrive l'editor stesso.</p>
  </div>
</section>
<section class="band">
  <div class="wrap prose-wide">
    <p>Tutto ciò che l'editor scrive, campo per campo, con un file completo da digitare e le demo che
      vale la pena leggere, è nella sua pagina: <a href="/docs/format/">il file di avvistamento</a>.</p>
    <p class="doc-try-actions"><a class="btn btn-primary" href="/docs/format/">Leggi il formato</a></p>
  </div>
</section>
`
  }
}
