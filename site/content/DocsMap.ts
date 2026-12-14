import type { Said, SiteLanguage } from "../SitePage.js"

/** What the map says, in one language: the drawing itself is written once, in `render`. */
interface DocsMapText {
  title: string
  desc: string
  case: string
  observation: string
  observationSub: string
  observationMany: string
  replayed: string
  reading: string
  readingSub: string
  interview: string
  interviewSub: string
  witness: string
  investigator: string
  reads: string
  moment: string
  passages: string
  answers: string
  conducts: string
  reconstructs: string
  proposes: string
}

/**
 * The documentation's map: a case, the three kinds of event it holds, and the work of an investigator through them, in the order it is
 * done. The investigator is the one who uses UFO@home most of the time: from what the witness said in interviews (often prepared by a
 * questionnaire), they reconstruct the sighting, then test hypotheses against it, the readings. A witness can record their own sighting,
 * but few will without training, so the drawing does not start from them. The two replayed events, sighting and reading, share a band:
 * both are visual simulations. Each box links to the page that says it in full, so the drawing is also the way in.
 *
 * Drawn as inline SVG with the site's colour variables, so it follows the light and dark themes like the text around it.
 */
export class DocsMap {

  private readonly text: Said<DocsMapText> = {
    en: {
      title: "A case and the investigator's work",
      desc: "In a case, the investigator first conducts one or more interviews of the witness, often after a questionnaire; from them they "
        + "reconstruct the sighting, each moment of it tied to the passages it rests on; then they propose readings, hypotheses replayed under "
        + "the same conditions as the sighting.",
      case: "Case",
      observation: "Sighting",
      observationSub: "the reconstruction",
      observationMany: "one per witness",
      replayed: "visual simulations, replayed in the player",
      reading: "Reading",
      readingSub: "a hypothesis",
      interview: "Interview",
      interviewSub: "what the witness said",
      witness: "Witness",
      investigator: "Investigator",
      reads: "interprets",
      moment: "a moment",
      passages: "↔ its passages",
      answers: "answers",
      conducts: "① conducts",
      reconstructs: "② reconstructs",
      proposes: "③ proposes"
    },
    fr: {
      title: "Un dossier et le travail de l'enquêteur",
      desc: "Dans un dossier, l'enquêteur mène d'abord une ou plusieurs interviews du témoin, souvent après un questionnaire ; il en tire "
        + "la reconstitution de l'observation, chacun de ses moments lié aux passages qui le fondent ; puis il propose des lectures, des "
        + "hypothèses rejouées dans les mêmes conditions que l'observation.",
      case: "Dossier",
      observation: "Observation",
      observationSub: "la reconstitution",
      observationMany: "une par témoin",
      replayed: "simulations visuelles, rejouées dans le lecteur",
      reading: "Lecture",
      readingSub: "une hypothèse",
      interview: "Interview",
      interviewSub: "ce que le témoin a dit",
      witness: "Témoin",
      investigator: "Enquêteur",
      reads: "interprète",
      moment: "un moment",
      passages: "↔ ses passages",
      answers: "répond",
      conducts: "① mène",
      reconstructs: "② reconstitue",
      proposes: "③ propose"
    },
    es: {
      title: "Un caso y el trabajo del investigador",
      desc: "En un caso, el investigador conduce primero una o varias entrevistas del testigo, a menudo tras un cuestionario; de ellas saca "
        + "la reconstrucción de la observación, cada momento ligado a los pasajes en que se apoya; luego propone lecturas, hipótesis "
        + "reproducidas en las mismas condiciones que la observación.",
      case: "Caso",
      observation: "Observación",
      observationSub: "la reconstrucción",
      observationMany: "una por testigo",
      replayed: "simulaciones visuales, reproducidas en el reproductor",
      reading: "Lectura",
      readingSub: "una hipótesis",
      interview: "Entrevista",
      interviewSub: "lo que dijo el testigo",
      witness: "Testigo",
      investigator: "Investigador",
      reads: "interpreta",
      moment: "un momento",
      passages: "↔ sus pasajes",
      answers: "responde",
      conducts: "① conduce",
      reconstructs: "② reconstruye",
      proposes: "③ propone"
    },
    it: {
      title: "Un caso e il lavoro dell'investigatore",
      desc: "In un caso, l'investigatore conduce prima una o più interviste del testimone, spesso dopo un questionario; ne ricava la "
        + "ricostruzione dell'osservazione, ogni momento legato ai passaggi su cui si fonda; poi propone letture, ipotesi riprodotte nelle "
        + "stesse condizioni dell'osservazione.",
      case: "Caso",
      observation: "Osservazione",
      observationSub: "la ricostruzione",
      observationMany: "una per testimone",
      replayed: "simulazioni visive, riprodotte nel lettore",
      reading: "Lettura",
      readingSub: "un'ipotesi",
      interview: "Intervista",
      interviewSub: "ciò che ha detto il testimone",
      witness: "Testimone",
      investigator: "Investigatore",
      reads: "interpreta",
      moment: "un momento",
      passages: "↔ i suoi passaggi",
      answers: "risponde",
      conducts: "① conduce",
      reconstructs: "② ricostruisce",
      proposes: "③ propone"
    }
  }

  render(language: SiteLanguage): string {
    const t = this.text[language]
    // Left to right in the order of the work: the interview, the sighting drawn from it, the readings tested against it. The investigator
    // stands below, doing each in turn; the witness, on the left, only answers.
    return `<div class="docs-map">
  <svg viewBox="0 0 920 450" role="img" aria-labelledby="docs-map-title docs-map-desc">
    <title id="docs-map-title">${t.title}</title>
    <desc id="docs-map-desc">${t.desc}</desc>
    <defs>
      <marker id="docs-map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <path class="head" d="M0 0 L10 5 L0 10 Z"/>
      </marker>
    </defs>
    <a data-concept="case" href="/docs/case/">
      <rect class="case" x="130" y="16" width="774" height="300" rx="16"/>
      <text class="case-label" x="152" y="48">${t.case}</text>
    </a>

    <rect class="replayed" x="416" y="64" width="474" height="160" rx="12"/>
    <text class="replayed-label" x="880" y="214">▶ ${t.replayed}</text>

    <a data-concept="interview" href="/docs/interview/">${this.box(156, 92, 178, t.interview, t.interviewSub)}</a>

    <a data-concept="observation" href="/docs/format/">
      <rect class="box back" x="452" y="104" width="180" height="72" rx="10"/>
      <rect class="box back" x="446" y="98" width="180" height="72" rx="10"/>
      ${this.box(440, 92, 180, t.observation, t.observationSub, "primary replay")}
    </a>
    <text class="note" x="536" y="196">${t.observationMany}</text>

    <a data-concept="reading" href="/docs/format/readings/">${this.box(704, 92, 170, t.reading, t.readingSub, "replay")}</a>

    <line class="link dashed" x1="338" y1="140" x2="436" y2="140" marker-start="url(#docs-map-arrow)" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="386" y="112">${t.moment}</text>
    <text class="label" x="386" y="128">${t.passages}</text>
    <line class="link" x1="704" y1="128" x2="638" y2="128" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="671" y="118">${t.reads}</text>

    <a data-concept="witness" href="/docs/witness/">${this.person(62, 150, t.witness)}</a>
    <line class="role" x1="90" y1="136" x2="152" y2="128" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="118" y="120">${t.answers}</text>

    ${this.person(520, 384, t.investigator)}
    <line class="role" x1="494" y1="364" x2="250" y2="168" marker-end="url(#docs-map-arrow)"/>
    <text class="label end" x="352" y="262">${t.conducts}</text>
    <line class="role" x1="520" y1="356" x2="530" y2="182" marker-end="url(#docs-map-arrow)"/>
    <text class="label start" x="534" y="262">${t.reconstructs}</text>
    <line class="role" x1="546" y1="364" x2="784" y2="168" marker-end="url(#docs-map-arrow)"/>
    <text class="label start" x="690" y="262">${t.proposes}</text>
  </svg>
</div>`
  }

  /** A kind of event: its name, and what it is in a few words. */
  private box(x: number, y: number, width: number, name: string, sub: string, kind = ""): string {
    const middle = x + width / 2
    // A replayed event carries the player's ▶, the one thing the interview does not have.
    const play = kind.includes("replay") ? `
      <path class="play" d="M${x + 12} ${y + 10} L${x + 24} ${y + 17} L${x + 12} ${y + 24} Z"/>` : ""
    return `<rect class="box ${kind}" x="${x}" y="${y}" width="${width}" height="72" rx="10"/>${play}
      <text class="name" x="${middle}" y="${y + 32}">${name}</text>
      <text class="sub" x="${middle}" y="${y + 54}">${sub}</text>`
  }

  /** Somebody behind the events, outside the case: they are not one of its documents. */
  private person(cx: number, cy: number, name: string): string {
    return `<g class="person">
      <circle cx="${cx}" cy="${cy - 22}" r="13"/>
      <path d="M${cx - 20} ${cy + 22} Q${cx - 20} ${cy - 4} ${cx} ${cy - 4} Q${cx + 20} ${cy - 4} ${cx + 20} ${cy + 22} Z"/>
      <text x="${cx}" y="${cy + 44}">${name}</text>
    </g>`
  }
}
