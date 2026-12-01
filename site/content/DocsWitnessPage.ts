import { DocsSection } from "./DocsSection.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"

/** What the page says, in one language: the markup around it is written once, in `render`. */
interface WitnessDocText {
  lede: string
  saysHeading: string
  saysIntro: string
  /** One row per section of the editor's Witness tab, in its order: the section's name, then what it holds. */
  sections: ReadonlyArray<readonly [string, string]>
  severalHeading: string
  several: string
  privacyHeading: string
  privacyIntro: string
  privacy: ReadonlyArray<string>
  privacyOutro: string
}

/**
 * The witness: what a recording can say of the person who saw, as the editor's Witness tab lays it out, and the care that saying it calls
 * for. The fields are the format's (see DocsFormatPage, `observer` and `account`); this page is for whoever fills them in.
 */
export class DocsWitnessPage extends DocsSection {

  readonly meta: PageMeta = {
    slug: "docs/witness",
    navLabel: { en: "Witness", fr: "Témoin", es: "Testigo", it: "Testimone" },
    title: { en: "The witness", fr: "Le témoin", es: "El testigo", it: "Il testimone" },
    description: {
      en: "What an observation can say of its witness, section by section of the editor's Witness tab, and the precautions to take before publishing it.",
      fr: "Ce qu'une observation peut dire de son témoin, section par section de l'onglet Témoin de l'éditeur, et les précautions à prendre avant de la publier.",
      es: "Lo que una observación puede decir de su testigo, sección por sección de la pestaña Testigo del editor, y las precauciones que tomar antes de publicarla.",
      it: "Ciò che un'osservazione può dire del suo testimone, sezione per sezione della scheda Testimone dell'editor, e le precauzioni da prendere prima di pubblicarla."
    },
    asideFromNav: true
  }

  private readonly text: Said<WitnessDocText> = {
    en: {
      lede: "An observation is one witness's account. What is known of that person (who they are, how their account was collected, through what they looked) changes how far each of their values can be trusted, and the simulation along with it.",
      saysHeading: "What a recording says of its witness",
      saysIntro: "Everything is optional: an observation can be replayed with no witness named at all. In the editor, it is the <strong>Witness</strong> tab, section by section:",
      sections: [
        ["Identity", "A title (what the witness is called on screen), a last name, first names. Under <em>More settings</em>, an identifier pointing at a person already documented (on RR0, their directory)."],
        ["Profile", "Age at the time, birth date, occupation, its category and whether they are a graduate: the last two are what the evaluation methods (Ballester-Guasp) ask for."],
        ["Testimony", "How the account was collected (on site, in person, by telephone, questionnaire, letter, online, press, official report), how long the investigation took, where it is published, whether the witness was contacted again, how the witnesses are related, and what they were doing."],
        ["Strangeness", "The seven factors the investigators judged: appearance, movement, incongruity, detection, proximity, beings, traces."],
        ["Vision", "What they looked through: the naked eye, glasses, binoculars, a camera or a phone with its focal length, aperture, exposure, film or sensitivity, and a window or a windscreen in between."],
        ["Perception", "Only what differs from a typical witness: colour vision, alcohol, fatigue."],
        ["Conditions of the account", "How long after the facts this account was given, which version it is, the word the witness used, and whether they spoke to the other witnesses before."],
        ["Viewing conditions", "Eyes adapted to the dark, corrected vision, a bright light just before."],
        ["Moon gauge", "The witness shows the full Moon as they showed the phenomenon: their own factor for angular sizes, measured once per witness."],
        ["This witness's error parameters", "How far this witness's values may be off, computed from the above and from the studies: never typed in."]
      ],
      severalHeading: "Several witnesses",
      several: "Each witness has an observation of their own, and the observations of the same event are gathered in a <a data-concept=\"case\" href=\"/docs/case/\">case</a>. An <a data-concept=\"interview\" href=\"/docs/interview/\">interview</a> names the witnesses who took part in it, by their observation.",
      privacyHeading: "Privacy",
      privacyIntro: "A witness is a real person, who did not necessarily ask to be published. Whoever publishes a recording answers for what it contains.",
      privacy: [
        "<strong>Name someone only if they agreed</strong>, or published their account themselves. Otherwise, initials are enough: <em>Q. B.</em> rather than a name. The editor says so under the name fields, as soon as the Witness tab is opened.",
        "<strong>When you save, the editor warns you of what the recording names or locates</strong>: a last name, first names, a name written into an identifier or into the account, a street address, an e-mail address, a telephone number. It lists only what is new since the file was opened, and offers three answers: replace the names with initials, save anyway, or go back. It decides nothing for you.",
        "<strong>A place and a date can identify somebody without any name</strong>, which no check can tell. A witness who saw it from home is located at home: make the position approximate when it is not needed precisely.",
        "<strong>A questionnaire tells what may be published from what may not.</strong> Its answers are the turns of an interview, which can be shared like the rest of the case. A question marked <code>confidential</code> (a precise address, a name) is different: its answer is encrypted in the browser for the one body that receives the testimony, which alone can read it; without such a recipient, it is kept in no file. See <a href=\"/docs/interview/#questionnaires\">Questionnaires</a>.",
        "<strong>An interview can have passages taken out</strong>, and say who approved it: see <a href=\"/docs/interview/#taking-passages-out\">Interviews</a>."
      ],
      privacyOutro: "What the site and the editor send, and to whom, is on the <a href=\"/privacy/\">Privacy</a> page: nothing is written to a server, and the file stays yours until you publish it."
    },
    fr: {
      lede: "Une observation est le témoignage d'un témoin. Ce que l'on sait de cette personne (qui elle est, comment son récit a été recueilli, à travers quoi elle a regardé) change le crédit à accorder à chacune de ses valeurs, et la simulation avec.",
      saysHeading: "Ce qu'un enregistrement dit de son témoin",
      saysIntro: "Tout est facultatif : une observation se rejoue sans qu'aucun témoin soit nommé. Dans l'éditeur, c'est l'onglet <strong>Témoin</strong>, section par section :",
      sections: [
        ["Identité", "Un titre (ce qui désigne le témoin à l'écran), un nom de famille, des prénoms. Sous <em>Plus de réglages</em>, un identifiant qui renvoie à une personne déjà documentée (sur RR0, son répertoire)."],
        ["Profil", "L'âge alors, la date de naissance, la profession, sa catégorie et un diplôme du supérieur : ces deux derniers sont ce que demandent les méthodes d'évaluation (Ballester-Guasp)."],
        ["Témoignage", "Comment le récit a été recueilli (enquête sur site, entretien, téléphone, questionnaire, lettre, en ligne, presse, rapport officiel), la durée de l'enquête, où il est publié, si le témoin a été recontacté, les liens entre témoins, et ce qu'il faisait."],
        ["Étrangeté", "Les sept facteurs jugés par les enquêteurs : apparence, mouvement, incongruité, détection, proximité, êtres, traces."],
        ["Vision", "Ce à travers quoi il regardait : l'œil nu, des lunettes, des jumelles, un appareil photo ou un téléphone avec sa focale, son diaphragme, son temps de pose, sa pellicule ou sa sensibilité, et une vitre ou un pare-brise entre les deux."],
        ["Perception", "Seulement ce qui diffère d'un témoin ordinaire : vision des couleurs, alcool, fatigue."],
        ["Conditions du témoignage", "Combien de temps après les faits ce récit a été fait, de quelle version il s'agit, le mot employé par le témoin, et s'il avait parlé aux autres témoins avant."],
        ["Conditions de vue", "Des yeux adaptés à l'obscurité, une vue corrigée, une lumière vive juste avant."],
        ["Jauge Lune", "Le témoin montre la pleine Lune comme il a montré le phénomène : son propre facteur pour les tailles angulaires, relevé une fois par témoin."],
        ["Paramètres d'erreur de ce témoin", "De combien les valeurs de ce témoin peuvent s'écarter, calculé d'après ce qui précède et les études : jamais saisi."]
      ],
      severalHeading: "Plusieurs témoins",
      several: "Chaque témoin a sa propre observation, et les observations d'un même événement sont réunies dans un <a data-concept=\"case\" href=\"/docs/case/\">dossier</a>. Une <a data-concept=\"interview\" href=\"/docs/interview/\">interview</a> nomme les témoins qui y ont pris part, par leur observation.",
      privacyHeading: "Confidentialité",
      privacyIntro: "Un témoin est une personne réelle, qui n'a pas forcément demandé à être publiée. Celui qui publie un enregistrement répond de ce qu'il contient.",
      privacy: [
        "<strong>Ne nommez quelqu'un que s'il y a consenti</strong>, ou s'il a publié lui-même son témoignage. Sinon, des initiales suffisent : <em>Q. B.</em> plutôt qu'un nom. L'éditeur le rappelle sous les champs du nom, dès l'ouverture de l'onglet Témoin.",
        "<strong>À la sauvegarde, l'éditeur vous avertit de ce que l'enregistrement nomme ou situe</strong> : un nom de famille, des prénoms, un nom écrit dans un identifiant ou dans le récit, une adresse postale, une adresse électronique, un numéro de téléphone. Il ne liste que ce qui est nouveau depuis l'ouverture du fichier, et propose trois réponses : remplacer les noms par des initiales, sauver quand même, ou revenir. Il ne décide rien à votre place.",
        "<strong>Un lieu et une date peuvent identifier quelqu'un sans aucun nom</strong>, ce qu'aucune vérification ne peut savoir. Un témoin qui a vu depuis chez lui est situé chez lui : rendez la position approximative quand elle n'est pas nécessaire à la précision.",
        "<strong>Un questionnaire distingue ce qui est publiable de ce qui ne l'est pas.</strong> Ses réponses sont les tours de parole d'une interview, qui se partage comme le reste du dossier. Une question marquée <code>confidential</code> (une adresse précise, un nom) est à part : sa réponse est chiffrée dans le navigateur pour le seul organisme qui reçoit le témoignage, qui est seul à pouvoir la lire ; sans destinataire, elle n'est gardée dans aucun fichier. Voir <a href=\"/docs/interview/#questionnaires\">Questionnaires</a>.",
        "<strong>Une interview peut avoir des passages retirés</strong>, et dire qui l'a approuvée : voir <a href=\"/docs/interview/#taking-passages-out\">Les interviews</a>."
      ],
      privacyOutro: "Ce que le site et l'éditeur envoient, et à qui, est sur la page <a href=\"/privacy/\">Confidentialité</a> : rien n'est écrit sur un serveur, et le fichier reste le vôtre jusqu'à ce que vous le publiiez."
    },
    es: {
      lede: "Una observación es el testimonio de un testigo. Lo que se sabe de esa persona (quién es, cómo se recogió su relato, a través de qué miró) cambia el crédito que merece cada uno de sus valores, y la simulación con ellos.",
      saysHeading: "Lo que una grabación dice de su testigo",
      saysIntro: "Todo es opcional: una observación se reproduce sin que se nombre a ningún testigo. En el editor, es la pestaña <strong>Testigo</strong>, sección por sección:",
      sections: [
        ["Identidad", "Un título (lo que designa al testigo en pantalla), un apellido, nombres. En <em>Más ajustes</em>, un identificador que remite a una persona ya documentada (en RR0, su directorio)."],
        ["Perfil", "La edad entonces, la fecha de nacimiento, la profesión, su categoría y si tiene estudios superiores: estos dos últimos son lo que piden los métodos de evaluación (Ballester-Guasp)."],
        ["Testimonio", "Cómo se recogió el relato (investigación in situ, entrevista, teléfono, cuestionario, carta, en línea, prensa, informe oficial), cuánto duró la investigación, dónde está publicado, si se volvió a contactar al testigo, la relación entre testigos y lo que hacía."],
        ["Extrañeza", "Los siete factores que juzgaron los investigadores: apariencia, movimiento, incongruencia, detección, proximidad, seres, huellas."],
        ["Visión", "A través de qué miraba: a simple vista, gafas, prismáticos, una cámara o un teléfono con su focal, su diafragma, su tiempo de exposición, su película o su sensibilidad, y un cristal o un parabrisas de por medio."],
        ["Percepción", "Solo lo que difiere de un testigo corriente: visión de los colores, alcohol, cansancio."],
        ["Condiciones del testimonio", "Cuánto tiempo después de los hechos se dio este relato, qué versión es, la palabra que usó el testigo y si había hablado antes con los otros testigos."],
        ["Condiciones de visión", "Ojos adaptados a la oscuridad, visión corregida, una luz intensa justo antes."],
        ["Calibre Luna", "El testigo muestra la Luna llena como mostró el fenómeno: su propio factor para los tamaños angulares, medido una vez por testigo."],
        ["Parámetros de error de este testigo", "Cuánto pueden desviarse los valores de este testigo, calculado a partir de lo anterior y de los estudios: nunca se escribe a mano."]
      ],
      severalHeading: "Varios testigos",
      several: "Cada testigo tiene su propia observación, y las observaciones de un mismo suceso se reúnen en un <a data-concept=\"case\" href=\"/docs/case/\">caso</a>. Una <a data-concept=\"interview\" href=\"/docs/interview/\">entrevista</a> nombra a los testigos que participaron en ella, por su observación.",
      privacyHeading: "Privacidad",
      privacyIntro: "Un testigo es una persona real, que no ha pedido necesariamente ser publicada. Quien publica una grabación responde de lo que contiene.",
      privacy: [
        "<strong>No nombres a nadie salvo que lo haya consentido</strong>, o que haya publicado él mismo su testimonio. Si no, bastan unas iniciales: <em>Q. B.</em> en lugar de un nombre. El editor lo recuerda bajo los campos del nombre, en cuanto se abre la pestaña Testigo.",
        "<strong>Al guardar, el editor te avisa de lo que la grabación nombra o localiza</strong>: un apellido, nombres, un nombre escrito en un identificador o en el relato, una dirección postal, una dirección de correo electrónico, un número de teléfono. Solo enumera lo nuevo desde que se abrió el archivo, y propone tres respuestas: sustituir los nombres por iniciales, guardar de todos modos o volver. No decide nada por ti.",
        "<strong>Un lugar y una fecha pueden identificar a alguien sin ningún nombre</strong>, lo que ninguna comprobación puede saber. Un testigo que lo vio desde su casa queda situado en su casa: haz aproximada la posición cuando no se necesite con precisión.",
        "<strong>Un cuestionario distingue lo que se puede publicar de lo que no.</strong> Sus respuestas son los turnos de una entrevista, que se comparte como el resto del caso. Una pregunta marcada <code>confidential</code> (una dirección precisa, un nombre) es aparte: su respuesta se cifra en el navegador para el único organismo que recibe el testimonio, el único que puede leerla; sin destinatario, no se guarda en ningún archivo. Ver <a href=\"/docs/interview/#questionnaires\">Cuestionarios</a>.",
        "<strong>Una entrevista puede tener pasajes retirados</strong>, y decir quién la aprobó: ver <a href=\"/docs/interview/#taking-passages-out\">Las entrevistas</a>."
      ],
      privacyOutro: "Lo que el sitio y el editor envían, y a quién, está en la página <a href=\"/privacy/\">Privacidad</a>: nada se escribe en un servidor, y el archivo sigue siendo tuyo hasta que lo publiques."
    },
    it: {
      lede: "Un'osservazione è la testimonianza di un testimone. Ciò che si sa di questa persona (chi è, come è stato raccolto il suo racconto, attraverso cosa ha guardato) cambia il credito da dare a ciascuno dei suoi valori, e la simulazione con essi.",
      saysHeading: "Ciò che una registrazione dice del suo testimone",
      saysIntro: "Tutto è facoltativo: un'osservazione si riproduce senza che alcun testimone sia nominato. Nell'editor è la scheda <strong>Testimone</strong>, sezione per sezione:",
      sections: [
        ["Identità", "Un titolo (ciò che designa il testimone sullo schermo), un cognome, dei nomi. Sotto <em>Altre impostazioni</em>, un identificativo che rimanda a una persona già documentata (su RR0, la sua cartella)."],
        ["Profilo", "L'età allora, la data di nascita, la professione, la sua categoria e se è laureato: questi ultimi due sono ciò che chiedono i metodi di valutazione (Ballester-Guasp)."],
        ["Testimonianza", "Come è stato raccolto il racconto (indagine sul posto, colloquio, telefono, questionario, lettera, online, stampa, rapporto ufficiale), quanto è durata l'indagine, dove è pubblicato, se il testimone è stato ricontattato, i legami tra testimoni e cosa stava facendo."],
        ["Stranezza", "I sette fattori giudicati dagli investigatori: aspetto, movimento, incongruenza, rilevamento, vicinanza, esseri, tracce."],
        ["Visione", "Attraverso cosa guardava: a occhio nudo, occhiali, binocolo, una fotocamera o un telefono con la sua focale, il diaframma, il tempo di posa, la pellicola o la sensibilità, e un vetro o un parabrezza in mezzo."],
        ["Percezione", "Solo ciò che differisce da un testimone comune: visione dei colori, alcol, stanchezza."],
        ["Condizioni della testimonianza", "Quanto tempo dopo i fatti è stato dato questo racconto, di quale versione si tratta, la parola usata dal testimone e se aveva parlato prima con gli altri testimoni."],
        ["Condizioni di visione", "Occhi adattati al buio, vista corretta, una luce intensa poco prima."],
        ["Calibro Luna", "Il testimone mostra la Luna piena come ha mostrato il fenomeno: il suo fattore per le dimensioni angolari, rilevato una volta per testimone."],
        ["Parametri d'errore di questo testimone", "Di quanto i valori di questo testimone possono scostarsi, calcolato da quanto precede e dagli studi: mai digitato."]
      ],
      severalHeading: "Più testimoni",
      several: "Ogni testimone ha la propria osservazione, e le osservazioni di uno stesso evento sono riunite in un <a data-concept=\"case\" href=\"/docs/case/\">caso</a>. Un'<a data-concept=\"interview\" href=\"/docs/interview/\">intervista</a> nomina i testimoni che vi hanno preso parte, tramite la loro osservazione.",
      privacyHeading: "Riservatezza",
      privacyIntro: "Un testimone è una persona reale, che non ha necessariamente chiesto di essere pubblicata. Chi pubblica una registrazione risponde di ciò che contiene.",
      privacy: [
        "<strong>Nomina qualcuno solo se ha acconsentito</strong>, o se ha pubblicato egli stesso la sua testimonianza. Altrimenti bastano le iniziali: <em>Q. B.</em> invece di un nome. L'editor lo ricorda sotto i campi del nome, appena si apre la scheda Testimone.",
        "<strong>Al salvataggio, l'editor ti avverte di ciò che la registrazione nomina o localizza</strong>: un cognome, dei nomi, un nome scritto in un identificativo o nel racconto, un indirizzo postale, un indirizzo e-mail, un numero di telefono. Elenca solo ciò che è nuovo da quando il file è stato aperto, e propone tre risposte: sostituire i nomi con le iniziali, salvare comunque o tornare indietro. Non decide nulla al posto tuo.",
        "<strong>Un luogo e una data possono identificare qualcuno senza alcun nome</strong>, cosa che nessun controllo può sapere. Un testimone che ha visto da casa è situato a casa sua: rendi approssimativa la posizione quando non serve precisa.",
        "<strong>Un questionario distingue ciò che è pubblicabile da ciò che non lo è.</strong> Le sue risposte sono i turni di un'intervista, che si condivide come il resto del caso. Una domanda segnata <code>confidential</code> (un indirizzo preciso, un nome) è a parte: la sua risposta è cifrata nel browser per il solo organismo che riceve la testimonianza, l'unico a poterla leggere; senza destinatario, non è conservata in nessun file. Vedi <a href=\"/docs/interview/#questionnaires\">Questionari</a>.",
        "<strong>Un'intervista può avere passaggi rimossi</strong>, e dire chi l'ha approvata: vedi <a href=\"/docs/interview/#taking-passages-out\">Le interviste</a>."
      ],
      privacyOutro: "Ciò che il sito e l'editor inviano, e a chi, è nella pagina <a href=\"/privacy/\">Privacy</a>: nulla viene scritto su un server, e il file resta tuo finché non lo pubblichi."
    }
  }

  render(language: SiteLanguage): string {
    const t = this.text[language]
    return this.hero(language, this.meta.title, { en: t.lede, fr: t.lede, es: t.lede, it: t.lede }) + `
<section class="band">
  <div class="wrap prose-wide">
    <h2>${t.saysHeading}</h2>
    <p>${t.saysIntro}</p>
    <ul>
      ${t.sections.map(([name, holds]) => `<li><strong>${name}.</strong> ${holds}</li>`).join("\n      ")}
    </ul>

    <h2>${t.severalHeading}</h2>
    <p>${t.several}</p>

    <h2>${t.privacyHeading}</h2>
    <p>${t.privacyIntro}</p>
    <ul>
      ${t.privacy.map(item => `<li>${item}</li>`).join("\n      ")}
    </ul>
    <p>${t.privacyOutro}</p>
  </div>
</section>
`
  }
}
