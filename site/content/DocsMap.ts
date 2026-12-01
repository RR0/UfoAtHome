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
  isAbout: string
  moment: string
  tells: string
  answers: string
  conducts: string
  proposes: string
}

/**
 * The documentation's map: a case, the three kinds of event it holds, how they refer to each other, and the two people
 * behind them. The two replayed ones, observation and reading, share a band: both are visual simulations. Each box links to the page that says it in full, so the drawing is also the way in.
 *
 * Drawn as inline SVG with the site's colour variables, so it follows the light and dark themes like the text around it.
 */
export class DocsMap {

  private readonly text: Said<DocsMapText> = {
    en: {
      title: "A case and what it holds",
      desc: "A case gathers observations, one per witness, each replayed; readings, each another explanation of an observation; "
        + "and interviews, each about an observation. The witness tells the observation and answers the interview; the investigator conducts "
        + "the interview and proposes readings.",
      case: "Case",
      observation: "Observation",
      observationSub: "a testimony",
      observationMany: "one per witness",
      replayed: "visual simulations, replayed in the player",
      reading: "Reading",
      readingSub: "another explanation",
      interview: "Interview",
      interviewSub: "what was said, kept",
      witness: "Witness",
      investigator: "Investigator",
      reads: "interprets",
      isAbout: "is about",
      moment: "a moment ↔ its passages",
      tells: "tells",
      answers: "answers",
      conducts: "conducts",
      proposes: "proposes"
    },
    fr: {
      title: "Un dossier et ce qu'il contient",
      desc: "Un dossier réunit des observations, une par témoin, chacune rejouée ; des lectures, chacune une autre explication d'une observation ; "
        + "et des interviews, chacune portant sur une observation. Le témoin raconte l'observation et répond à l'interview ; l'enquêteur mène "
        + "l'interview et propose des lectures.",
      case: "Dossier",
      observation: "Observation",
      observationSub: "un témoignage",
      observationMany: "une par témoin",
      replayed: "simulations visuelles, rejouées dans le lecteur",
      reading: "Lecture",
      readingSub: "une autre explication",
      interview: "Interview",
      interviewSub: "ce qui a été dit, gardé",
      witness: "Témoin",
      investigator: "Enquêteur",
      reads: "interprète",
      isAbout: "porte sur",
      moment: "un moment ↔ ses passages",
      tells: "raconte",
      answers: "répond",
      conducts: "mène",
      proposes: "propose"
    },
    es: {
      title: "Un caso y lo que contiene",
      desc: "Un caso reúne observaciones, una por testigo, cada una reproducida; lecturas, cada una otra explicación de una observación; "
        + "y entrevistas, cada una sobre una observación. El testigo cuenta la observación y responde a la entrevista; el investigador "
        + "conduce la entrevista y propone lecturas.",
      case: "Caso",
      observation: "Observación",
      observationSub: "un testimonio",
      observationMany: "una por testigo",
      replayed: "simulaciones visuales, reproducidas en el reproductor",
      reading: "Lectura",
      readingSub: "otra explicación",
      interview: "Entrevista",
      interviewSub: "lo que se dijo, guardado",
      witness: "Testigo",
      investigator: "Investigador",
      reads: "interpreta",
      isAbout: "trata de",
      moment: "un momento ↔ sus pasajes",
      tells: "cuenta",
      answers: "responde",
      conducts: "conduce",
      proposes: "propone"
    },
    it: {
      title: "Un caso e ciò che contiene",
      desc: "Un caso riunisce osservazioni, una per testimone, ciascuna riprodotta; letture, ciascuna un'altra spiegazione di un'osservazione; "
        + "e interviste, ciascuna su un'osservazione. Il testimone racconta l'osservazione e risponde all'intervista; l'investigatore "
        + "conduce l'intervista e propone letture.",
      case: "Caso",
      observation: "Osservazione",
      observationSub: "una testimonianza",
      observationMany: "una per testimone",
      replayed: "simulazioni visive, riprodotte nel lettore",
      reading: "Lettura",
      readingSub: "un'altra spiegazione",
      interview: "Intervista",
      interviewSub: "ciò che è stato detto, conservato",
      witness: "Testimone",
      investigator: "Investigatore",
      reads: "interpreta",
      isAbout: "riguarda",
      moment: "un momento ↔ i suoi passaggi",
      tells: "racconta",
      answers: "risponde",
      conducts: "conduce",
      proposes: "propone"
    }
  }

  render(language: SiteLanguage): string {
    const t = this.text[language]
    return `<div class="docs-map">
  <svg viewBox="0 0 820 380" role="img" aria-labelledby="docs-map-title docs-map-desc">
    <title id="docs-map-title">${t.title}</title>
    <desc id="docs-map-desc">${t.desc}</desc>
    <defs>
      <marker id="docs-map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <path class="head" d="M0 0 L10 5 L0 10 Z"/>
      </marker>
    </defs>
    <a data-concept="case" href="/docs/case/">
      <rect class="case" x="150" y="16" width="520" height="348" rx="16"/>
      <text class="case-label" x="172" y="48">${t.case}</text>
    </a>

    <rect class="replayed" x="166" y="64" width="492" height="138" rx="12"/>
    <text class="replayed-label" x="648" y="192">▶ ${t.replayed}</text>

    <a data-concept="observation" href="/docs/format/">
      <rect class="box back" x="192" y="92" width="190" height="72" rx="10"/>
      <rect class="box back" x="186" y="86" width="190" height="72" rx="10"/>
      ${this.box(180, 80, 190, t.observation, t.observationSub, "primary replay")}
    </a>
    <text class="note" x="275" y="182">${t.observationMany}</text>

    <a data-concept="reading" href="/docs/format/readings/">${this.box(460, 80, 186, t.reading, t.readingSub, "replay")}</a>
    <a data-concept="interview" href="/docs/interview/">${this.box(180, 252, 190, t.interview, t.interviewSub)}</a>

    <line class="link" x1="460" y1="116" x2="386" y2="116" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="423" y="106">${t.reads}</text>
    <line class="link" x1="215" y1="252" x2="215" y2="168" marker-end="url(#docs-map-arrow)"/>
    <text class="label start" x="223" y="232">${t.isAbout}</text>
    <line class="link dashed" x1="335" y1="168" x2="335" y2="250" marker-start="url(#docs-map-arrow)" marker-end="url(#docs-map-arrow)"/>
    <text class="label start" x="343" y="232">${t.moment}</text>

    <a data-concept="witness" href="/docs/witness/">${this.person(70, 150, t.witness)}</a>
    <line class="role" x1="96" y1="138" x2="178" y2="118" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="128" y="118">${t.tells}</text>
    <line class="role" x1="88" y1="176" x2="178" y2="280" marker-end="url(#docs-map-arrow)"/>
    <text class="label end" x="112" y="238">${t.answers}</text>

    ${this.person(750, 270, t.investigator)}
    <line class="role" x1="726" y1="288" x2="372" y2="288" marker-end="url(#docs-map-arrow)"/>
    <text class="label" x="560" y="280">${t.conducts}</text>
    <line class="role" x1="736" y1="242" x2="652" y2="156" marker-end="url(#docs-map-arrow)"/>
    <text class="label start" x="706" y="184">${t.proposes}</text>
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
