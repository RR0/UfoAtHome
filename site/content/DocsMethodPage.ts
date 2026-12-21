import { DocsSection } from "./DocsSection.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"

const title = {
  fr: "2D puis 3D, de l’observation aux lectures",
  en: "2D then 3D, from sighting to readings",
  es: "Primero 2D y luego 3D, de la observación a las lecturas",
  it: "Prima 2D, poi 3D, dall’osservazione alle letture"
}

const description = {
  fr: "Comment reconstituer ce qu’un témoin dit avoir vu, puis vérifier si chaque hypothèse s’accorde avec les faits connus et reproduit son récit.",
  en: "How to reconstruct what a witness reports seeing, then check whether each hypothesis fits the known facts and reproduces the account.",
  es: "Cómo reconstruir lo que el testigo dice haber visto y comprobar si cada hipótesis concuerda con los hechos conocidos y reproduce su relato.",
  it: "Come ricostruire ciò che il testimone dice di aver visto e verificare se ogni ipotesi è compatibile con i fatti noti e riproduce il racconto."
}

interface MethodText {
  quote: string
  observation: string
  draw: string
  masking: string
  reading: string
  model: string
  noReading: string
  tests: string
  context: string
  projection: string
  limits: string
  tryIt: string
  controls: string
  create: string
  format: string
}

const text: Said<MethodText> = {
  fr: {
    quote: "« J’ai vu un disque orange passer derrière le clocher. J’ai pensé à un petit ballon, à une cinquantaine de mètres. »",
    observation: "L’observation, le témoignage reconstitué en 2D",
    draw: "Dans cet exemple fictif, le disque orange est une forme vue dans le ciel. Le ballon est déjà une explication. Recueillez d’abord le récit et les croquis du témoin sans lui montrer de simulation. L’<strong>observation</strong> en est la reconstitution visuelle, de son point de vue. Dessinez la forme dans son champ de vision et faites-la évoluer dans le temps. Distinguez ce qu’il précise de ce que vous devez estimer pour dessiner.",
    masking: "Dans l’observation 2D, vous pouvez indiquer qu’un <strong>élément du décor masque une forme</strong>, même si le décor est modélisé en 3D. Le témoin situe le disque derrière le clocher au moment du passage. Ce repère suffit pour reproduire ce qu’il a vu, sans préjuger de la distance réelle du disque. À Silly-le-Long, le montant du pare-brise masque ainsi les feux l’un après l’autre.",
    reading: "La lecture, une interprétation en 3D de l’observation",
    model: "Associez à l’observation une <strong>lecture</strong> par hypothèse, en commençant par celle du témoin s’il en propose une. Il suggère un ballon à 50 m. Supposons que son diamètre soit de 1 m. Un objet de 10 m à 500 m aurait la même largeur apparente, environ 1,15°. Pour tester chaque lecture, précisez qui la propose et quelles dimensions et trajectoires vous supposez. Une lecture peut aussi expliquer l’image par un reflet sur une vitre.",
    noReading: "<strong>Et si le témoin dit « Je ne sais pas ce que c’était » ?</strong> L’observation peut rester seule. Si un enquêteur propose ensuite une explication, attribuez-lui cette lecture. Dans le récit du clocher, on peut retenir le disque et son mouvement sans supposer que le témoin y a vu un ballon.",
    tests: "Deux vérifications pour chaque lecture",
    context: "<strong>La scène est-elle possible ?</strong> Vérifiez le lieu, l’heure, le relief et les contraintes physiques à partir de données indépendantes. Supposons qu’un relevé situe le clocher à 120 m. Un ballon à 50 m passerait devant. Si le clocher a bien masqué le disque, cette lecture échoue. L’objet à 500 m pourrait passer derrière.",
    projection: "<strong>Que verrait le témoin ?</strong> Revenez à sa position et à son orientation à chaque instant. Comparez la projection de la lecture à l’observation d’origine. Un écart de direction de 1° et une largeur × 1 signifient que les centres sont décalés malgré une même largeur apparente. Une hauteur × 1,5 signifie que la forme simulée paraît 50 % plus haute que celle du récit. Vérifiez aussi quand elle disparaît et réapparaît.",
    limits: "Tout témoin oculaire peut être sujet à des <a href=\"/roadmap/witness/\">biais de perception</a>. Il peut, par exemple, surestimer la taille apparente d’une lumière. Pour interpréter un écart, tenez compte de ces incertitudes et de la précision des données du terrain. Si le témoin a seulement dit « il a disparu », le passage derrière le clocher reste une hypothèse. Gardez l’observation intacte et notez ce qui concorde, ce qui contredit la lecture et ce qui reste indécidable. Plusieurs lectures peuvent convenir. La compatibilité ne suffit pas à identifier le phénomène.",
    tryIt: "Essayer sur le dossier de Silly-le-Long",
    controls: "Dans l’historique, regroupez les lectures par observation. Si l’historique est masqué, utilisez le menu <strong>Vue</strong>. Ouvrez la première observation de T1 (138 km/h au départ), puis sa lecture du triangle gris. Activez <strong>Comparer à l’observation</strong>. Les pointillés reprennent les formes du témoignage. Le triangle a été construit à partir de ce même récit.</p><p><strong>Suivez d’abord les directions.</strong> Choisissez l’avion du GEIPAN et revenez au début. Les directions du phénomène et de l’avion restent proches pendant la première minute. Dans cette simulation, les centres sont séparés de 3,1° à 00:56 et de 1,6° à 01:05. L’écart se creuse ensuite près du pont. Le film reprend les positions calculées par le lecteur toutes les demi-secondes.</p><p>Pour son <a href=\"https://www.cnes-geipan.fr/fr/cas/2015-05-09194\">enquête sur Silly-le-Long</a>, le GEIPAN a utilisé le GPS de l’avion. La géométrie des déplacements du fourgon et de l’avion peut donner l’impression que le phénomène reste immobile près du pont. Le GEIPAN retient cet effet pivot et la concordance des directions sur une partie du trajet parmi les éléments qui motivent son <strong>classement A</strong>. Le GEIPAN retient la méprise avec un avion de tourisme. Sa <a href=\"https://www.cnes-geipan.fr/fr/actualites/methodologie-classification-geipan\">méthodologie de classification</a> parle de « quasi-preuve » pour la catégorie A. Son <a href=\"https://www.cnes-geipan.fr/en/glossaire\">glossaire</a> qualifie l’observation d’expliquée « sans aucune ambiguïté ».</p><p><strong>Comparez ensuite les largeurs apparentes.</strong> Revenez à 00:56. Le lecteur indique × 0,12 pour l’avion, soit environ 12 % de la largeur reconstituée d’après T1. De son côté, le GEIPAN cite dans son enquête une taille angulaire de 0,7° pour l’avion et des estimations de 14° à 27° pour le phénomène. Ces chiffres ne se rapportent pas nécessairement au même instant que l’arrêt sur image. La majorité des experts a retenu une illusion de perception. La comparaison seule ne permet pas de départager les effets de la perception, de la mémoire et des choix de reconstitution.</p><p><strong>Pour d’autres observations</strong>, ouvrez <strong>Ciel</strong> puis <strong>Avions</strong> dans l’<a href=\"/edit/\">éditeur</a>. Selon le lieu, la date et les données disponibles, vous pouvez suivre des trajectoires issues d’adsb.lol ou de Flightradar24 (abonnement et clé API personnels, consommation de crédits). Le film illustre cette commande avec le dossier de Montclair.",
    create: "Créer une lecture", format: "Comprendre le format des lectures"
  },
  en: {
    quote: "“I saw an orange disc go behind the bell tower. I thought it was a small balloon about fifty metres away.”",
    observation: "The sighting reconstructs the witness’s account in 2D",
    draw: "In this fictional example, the orange disc is a shape in the sky. The balloon is already an explanation. First collect the account and sketches without showing the witness a simulation. The <strong>sighting</strong> reconstructs the account visually from their viewpoint. Draw the shape in their field of view and show how it changes over time. Distinguish what the witness specified from what you had to estimate to draw it.",
    masking: "In 2D, you can specify that <strong>part of the scene hides a shape</strong>, even when the surroundings are modelled in 3D. Here, the witness reports that the disc passed behind the bell tower. You can reproduce that part of the account without assuming how far away the disc was. In the Silly-le-Long reconstruction, the windscreen pillar hides the lights one after another.",
    reading: "A reading interprets the sighting in 3D",
    model: "Attach one <strong>reading</strong> per hypothesis to the sighting, starting with the witness’s own if they offer one. They suggest a balloon 50 m away. Suppose its diameter is 1 m. A 10 m object at 500 m would have the same apparent width, about 1.15°. Record who proposes each reading and what dimensions and path you assume. A reading can also explain the image as a reflection in a window.",
    noReading: "<strong>What if the witness says “I don’t know what it was”?</strong> The sighting can stand alone. If an investigator later proposes a reading, credit it to them. In the tower example, you can keep the disc and its motion without assuming the witness thought it was a balloon.",
    tests: "Two checks for each reading",
    context: "<strong>Is the scene possible?</strong> Check the place, time, terrain and physical constraints against independent data. Suppose a survey puts the tower 120 m away. A balloon at 50 m would pass in front. If the tower really hid the disc, this reading fails. The object at 500 m could pass behind.",
    projection: "<strong>What would the witness see?</strong> Return to their position and viewing direction at each instant. Compare the projected image with the original sighting. A direction difference of 1° and width × 1 mean that the centres are offset despite equal apparent widths. Height × 1.5 means the simulated shape looks 50% taller than reported. Check when it disappears and reappears too.",
    limits: "Any eyewitness can experience <a href=\"/roadmap/witness/\">perceptual biases</a>. A light in the sky, for instance, may look larger than it is. Weigh each difference against the precision of the account and field data. If the witness only said “it disappeared”, passing behind the tower remains a hypothesis. Keep the sighting unchanged. Record what fits, what contradicts the reading and what remains undecided. Several readings may fit. Agreement alone cannot identify the phenomenon.",
    tryIt: "Try the Silly-le-Long case",
    controls: "In the case history, group readings by sighting. If the history is hidden, open the <strong>View</strong> menu. Select T1’s first sighting (initial speed 138 km/h), then the witness’s reading of a grey triangle. Turn on <strong>Compare with the sighting</strong>. The dashed outlines show the shapes the driver described. The triangle was modelled on that same account.</p><p><strong>Follow the directions first.</strong> Select GEIPAN’s aircraft and return to the start. The reported direction and that of the simulated plane stay close for the first minute. The two centres are 3.1° apart at 00:56 and 1.6° apart at 01:05. The gap widens near the bridge. The film plots the positions computed by the player every half second.</p><p>For its <a href=\"https://www.cnes-geipan.fr/fr/cas/2015-05-09194\">Silly-le-Long investigation</a>, GEIPAN used the aircraft’s onboard GPS data. As the van and plane travel in opposite directions, the line of sight can pivot around a point near the bridge. This can make the plane appear stationary. The pivot effect and the close match in direction along part of the route helped GEIPAN conclude that the witnesses had seen a light aircraft. Its <a href=\"https://www.cnes-geipan.fr/fr/actualites/methodologie-classification-geipan\">classification method</a> describes <strong>category A</strong> as near proof (<em>quasi-preuve</em>). Its <a href=\"https://www.cnes-geipan.fr/en/glossaire\">glossary</a> describes the sighting as unambiguously explained.</p><p><strong>Now compare apparent widths.</strong> Return to 00:56. The player shows ×0.12 for the aircraft, about 12% of the width reconstructed from T1’s account. Separately, GEIPAN reports an angular size of 0.7° for the plane and estimates of 14° to 27° for the phenomenon. These figures may refer to a different instant. Most experts attributed the discrepancy to a perceptual illusion. The comparison alone cannot tell us how much to attribute to perception, memory or choices made during reconstruction.</p><p><strong>For other sightings</strong>, open <strong>Sky</strong>, then <strong>Aircraft</strong> in the <a href=\"/edit/\">editor</a>. Depending on location, date and coverage, you can follow flight paths from adsb.lol or Flightradar24. The latter requires your own subscription and API key, and requests use credits. The film shows this feature in the Montclair case.",
    create: "Create a reading", format: "Reading file format"
  },
  es: {
    quote: "«Vi un disco naranja pasar detrás del campanario. Pensé que era un globo pequeño, a unos cincuenta metros».",
    observation: "La observación reconstruye el testimonio en 2D",
    draw: "En este ejemplo ficticio, el disco naranja es una forma en el cielo. El globo ya es una explicación. Recoja primero el relato y los dibujos del testigo sin mostrarle ninguna simulación. La <strong>observación</strong> reconstruye visualmente el relato desde su punto de vista. Dibuje la forma en su campo visual y reproduzca su evolución. Distinga lo que precisó el testigo de lo que tuvo que estimar para dibujarlo.",
    masking: "Ya en 2D puede indicar que <strong>un elemento del entorno oculta una forma</strong>, aunque el entorno esté modelado en 3D. En este ejemplo, el testigo dice que vio pasar el disco detrás del campanario. Puede reproducir ese paso sin fijar la distancia real del disco. En la reconstrucción de Silly-le-Long, el montante del parabrisas oculta las luces una tras otra.",
    reading: "La lectura interpreta la observación en 3D",
    model: "Asocie a la observación una <strong>lectura</strong> por hipótesis, empezando por la del testigo si la propone. Sugiere un globo a 50 m. Supongamos que mide 1 m de diámetro. Un objeto de 10 m a 500 m tendría la misma anchura aparente, unos 1,15°. Indique quién propone cada lectura y qué dimensiones y trayectoria supone. Una lectura también puede explicar la imagen por un reflejo en un cristal.",
    noReading: "<strong>¿Y si el testigo dice «No sé qué era»?</strong> Se puede conservar solo la observación. Si un investigador propone una explicación más adelante, atribúyale esa lectura. En el ejemplo del campanario, se puede conservar el disco y su movimiento sin suponer que el testigo creyó ver un globo.",
    tests: "Dos comprobaciones para cada lectura",
    context: "<strong>¿Es posible la escena?</strong> Contraste el lugar, la hora, el relieve y los límites físicos con datos independientes. Supongamos que una medición sitúa el campanario a 120 m. Un globo a 50 m pasaría por delante. Si el campanario ocultó el disco, esta lectura falla. El objeto a 500 m podría pasar por detrás.",
    projection: "<strong>¿Qué vería el testigo?</strong> Vuelva a su posición y orientación en cada instante. Compare la proyección con la observación original. Una diferencia de dirección de 1° y una anchura × 1 indican que los centros están desplazados aunque las anchuras aparentes coincidan. Una altura × 1,5 indica que la forma simulada parece un 50 % más alta que la descrita. Compruebe también cuándo desaparece y reaparece.",
    limits: "Los <a href=\"/roadmap/witness/\">sesgos de percepción</a> pueden afectar a cualquier testigo. Por ejemplo, una luz en el cielo puede parecer más grande de lo que es. Interprete las diferencias según la precisión del relato y de los datos del terreno. Si el testigo solo dijo «desapareció», el paso detrás del campanario sigue siendo una hipótesis. Mantenga intacta la observación y anote las coincidencias, las contradicciones y lo que queda sin resolver. Varias lecturas pueden encajar. La compatibilidad por sí sola no identifica el fenómeno.",
    tryIt: "Probar con el caso de Silly-le-Long",
    controls: "En el historial, agrupe las lecturas por observación. Si el historial está oculto, abra el menú <strong>Vista</strong>. Seleccione la primera observación de T1 (velocidad inicial de 138 km/h) y luego su lectura del triángulo gris. Active <strong>Comparar con la observación</strong>. Los contornos discontinuos reproducen las formas que describió el conductor. El modelo del triángulo se basa en ese mismo relato.</p><p><strong>Siga primero las direcciones.</strong> Elija el avión del GEIPAN y vuelva al principio. Durante el primer minuto, la dirección descrita por el testigo y la del avión simulado son muy próximas. La separación entre los centros es de 3,1° en 00:56 y de 1,6° en 01:05. La diferencia aumenta cerca del puente. El vídeo muestra las posiciones que calcula el reproductor cada medio segundo.</p><p>En su <a href=\"https://www.cnes-geipan.fr/fr/cas/2015-05-09194\">investigación de Silly-le-Long</a>, el GEIPAN utilizó los datos del GPS de a bordo. La furgoneta y el avión circulan en sentidos opuestos y la línea de visión puede girar alrededor de un punto cercano al puente. Esto puede dar la impresión de que el avión está inmóvil. El efecto pivote y la coincidencia de las direcciones durante parte del trayecto contribuyeron a que el GEIPAN concluyera que los testigos vieron una avioneta. Su <a href=\"https://www.cnes-geipan.fr/fr/actualites/methodologie-classification-geipan\">método de clasificación</a> describe la <strong>categoría A</strong> como una prueba casi concluyente (<em>quasi-preuve</em>). El <a href=\"https://www.cnes-geipan.fr/en/glossaire\">glosario</a> considera que la observación se ha explicado sin ambigüedad.</p><p><strong>Compare ahora las anchuras aparentes.</strong> Vuelva a 00:56. El reproductor indica ×0,12 para el avión, aproximadamente el 12 % de la anchura reconstruida a partir del relato de T1. Por su parte, el informe del GEIPAN cita un tamaño angular de 0,7° para el avión y estimaciones de entre 14° y 27° para el fenómeno. Estas cifras pueden corresponder a otro instante. La mayoría de los expertos atribuyó la diferencia a una ilusión perceptiva. La comparación por sí sola no permite determinar cuánto influyeron la percepción, la memoria y las decisiones tomadas al reconstruir la escena.</p><p><strong>Para otras observaciones</strong>, abra <strong>Cielo</strong> y luego <strong>Aviones</strong> en el <a href=\"/edit/\">editor</a>. Según el lugar, la fecha y la cobertura, podrá seguir las trayectorias que ofrecen adsb.lol o Flightradar24. Este último requiere una suscripción y una clave de API propias, y las consultas consumen créditos. El vídeo muestra la función con el caso de Montclair.",
    create: "Crear una lectura", format: "Formato de las lecturas"
  },
  it: {
    quote: "«Ho visto un disco arancione passare dietro il campanile. Ho pensato a un palloncino a una cinquantina di metri.»",
    observation: "L’osservazione ricostruisce la testimonianza in 2D",
    draw: "In questo esempio immaginario il disco arancione è una forma nel cielo. Il palloncino è già una spiegazione. Raccolga prima il racconto e i disegni del testimone senza mostrargli simulazioni. L’<strong>osservazione</strong> ricostruisce visivamente il racconto dal suo punto di vista. Disegni la forma nel suo campo visivo e ne riproduca l’evoluzione. Distingua ciò che il testimone ha precisato da ciò che ha dovuto stimare per disegnarlo.",
    masking: "Già in 2D può indicare che <strong>un elemento dello scenario nasconde una forma</strong>, anche se lo scenario è modellato in 3D. In questo esempio il testimone dice di aver visto il disco passare dietro il campanile. Può riprodurre questo passaggio senza stabilire a quale distanza si trovasse davvero il disco. Nella ricostruzione di Silly-le-Long, il montante del parabrezza nasconde le luci una dopo l’altra.",
    reading: "La lettura interpreta l’osservazione in 3D",
    model: "Associ all’osservazione una <strong>lettura</strong> per ipotesi, a partire da quella del testimone se ne propone una. Suggerisce un palloncino a 50 m. Supponiamo che abbia un diametro di 1 m. Un oggetto di 10 m a 500 m avrebbe la stessa larghezza apparente, circa 1,15°. Indichi chi propone ogni lettura e quali dimensioni e traiettorie ipotizza. Una lettura può anche spiegare l’immagine con un riflesso su un vetro.",
    noReading: "<strong>E se il testimone dice «Non so che cosa fosse»?</strong> Si può conservare la sola osservazione. Se in seguito un investigatore propone una spiegazione, gli si attribuisce quella lettura. Nell’esempio del campanile si possono conservare il disco e il suo movimento senza supporre che il testimone vi abbia visto un palloncino.",
    tests: "Due verifiche per ogni lettura",
    context: "<strong>La scena è possibile?</strong> Verifichi il luogo, l’ora, il rilievo e i vincoli fisici con dati indipendenti. Supponiamo che un rilievo collochi il campanile a 120 m. Un palloncino a 50 m passerebbe davanti. Se il campanile ha davvero nascosto il disco, questa lettura non regge. L’oggetto a 500 m potrebbe passare dietro.",
    projection: "<strong>Che cosa vedrebbe il testimone?</strong> Torni alla sua posizione e al suo orientamento in ogni istante. Confronti la proiezione con l’osservazione originale. Uno scarto di direzione di 1° e una larghezza × 1 indicano centri sfalsati a parità di larghezza apparente. Un’altezza × 1,5 indica che la forma simulata appare più alta del 50 % rispetto al racconto. Verifichi anche quando scompare e ricompare.",
    limits: "Le <a href=\"/roadmap/witness/\">distorsioni percettive</a> possono interessare qualsiasi testimone. Una luce nel cielo, ad esempio, può sembrare più grande di quanto sia. Valuti gli scarti secondo la precisione del racconto e dei dati sul terreno. Se il testimone ha detto soltanto «è scomparso», il passaggio dietro il campanile resta un’ipotesi. Mantenga intatta l’osservazione e annoti ciò che concorda, ciò che contraddice la lettura e ciò che resta incerto. Più letture possono essere compatibili. La compatibilità da sola non identifica il fenomeno.",
    tryIt: "Provare con il caso di Silly-le-Long",
    controls: "Nella cronologia, raggruppi le letture per osservazione. Se la cronologia è nascosta, apra il menu <strong>Vista</strong>. Scelga la prima osservazione di T1 (velocità iniziale di 138 km/h), poi la sua lettura del triangolo grigio. Attivi <strong>Confronta con l’osservazione</strong>. I contorni tratteggiati riproducono le forme descritte dal conducente. Il modello del triangolo si basa sullo stesso racconto.</p><p><strong>Segua prima le direzioni.</strong> Scelga l’aereo del GEIPAN e torni all’inizio. Nel primo minuto la direzione indicata dal testimone e quella dell’aereo simulato sono vicine. Lo scarto fra i due centri è di 3,1° a 00:56 e di 1,6° a 01:05. Aumenta vicino al ponte. Il video mostra le posizioni calcolate dal lettore ogni mezzo secondo.</p><p>Per la sua <a href=\"https://www.cnes-geipan.fr/fr/cas/2015-05-09194\">indagine su Silly-le-Long</a>, il GEIPAN ha usato i dati del GPS di bordo. Mentre il furgone e l’aereo procedono in direzioni opposte, la linea di vista può ruotare attorno a un punto vicino al ponte. L’aereo può così sembrare immobile. Questo effetto perno e la concordanza delle direzioni per un tratto del percorso hanno contribuito alla conclusione del GEIPAN che i testimoni avessero visto un aereo da turismo. Il <a href=\"https://www.cnes-geipan.fr/fr/actualites/methodologie-classification-geipan\">metodo di classificazione</a> associa alla <strong>categoria A</strong> una prova quasi conclusiva (<em>quasi-preuve</em>). Il <a href=\"https://www.cnes-geipan.fr/en/glossaire\">glossario</a> considera l’osservazione spiegata senza ambiguità.</p><p><strong>Confronti ora le larghezze apparenti.</strong> Torni a 00:56. Il lettore indica ×0,12 per l’aereo, circa il 12% della larghezza ricostruita dal racconto di T1. Il rapporto del GEIPAN riporta invece una dimensione angolare di 0,7° per l’aereo e stime fra 14° e 27° per il fenomeno. Queste cifre potrebbero riferirsi a un momento diverso. La maggioranza degli esperti ha attribuito lo scarto a un’illusione percettiva. Il solo confronto non permette di stabilire quanto abbiano inciso la percezione, la memoria e le scelte fatte nel ricostruire la scena.</p><p><strong>Per altre osservazioni</strong>, apra <strong>Cielo</strong> e poi <strong>Aerei</strong> nell’<a href=\"/edit/\">editor</a>. A seconda del luogo, della data e della copertura, può seguire le traiettorie fornite da adsb.lol o Flightradar24. Per quest’ultimo occorrono un abbonamento e una chiave API personali e le richieste consumano crediti. Il video mostra la funzione con il caso di Montclair.",
    create: "Creare una lettura", format: "Formato delle letture"
  }
}

export class DocsMethodPage extends DocsSection {
  readonly meta: PageMeta = { slug: "docs/method", title, navLabel: title, description, asideFromNav: true, asideFromFooter: true }

  render(language: SiteLanguage): string {
    const t = text[language]
    const film = `/method/method-${language}`
    const captions = { fr: "Français", en: "English", es: "Español", it: "Italiano" }[language]
    return this.hero(language, title, description) + `
<section class="band">
  <div class="wrap prose-wide">
    <p class="lede">${t.quote}</p>
    <figure style="max-width: 46rem; margin: 1.5rem 0">
      <video controls playsinline preload="none" width="960" height="540" style="width: 100%; height: auto"
        aria-label="${title[language]}" poster="${film}.jpg" src="${film}.mp4">
        <track kind="captions" src="${film}.vtt" srclang="${language}" label="${captions}">
      </video>
    </figure>
    <h2 id="in-2d-what-does-the-witness-describe">${t.observation}</h2>
    <p>${t.draw}</p>
    <p>${t.masking}</p>
    <h2 id="in-3d-what-could-produce-this-image">${t.reading}</h2>
    <p>${t.model}</p>
    <p>${t.noReading}</p>
    <h2>${t.tests}</h2>
    <p>${t.context}</p>
    <p>${t.projection}</p>
    <p>${t.limits}</p>
    <h2><a href="/play/?file=https://ufoathome.org/demo-data/case-silly-le-long.json">${t.tryIt}</a></h2>
    <p>${t.controls}</p>
    <p><a href="/docs/create/interpretation/">${t.create}</a> · <a href="/docs/format/readings/">${t.format}</a></p>
  </div>
</section>`
  }
}
