import type { CaseAnalysisMessages } from "./CaseAnalysisMessages.js"

export const caseAnalysisMessages_it = {
  heading: "Analisi del caso",
  intro: "Ciò che riguarda l'intero caso: le sue letture a confronto, le ipotesi soppesate, ciò che ne fanno gli strumenti dei vostri moduli, e il suo rapporto.",
  empty: "Ancora niente da analizzare: questo caso non ha alcuna lettura, e nessun modulo porta uno strumento di analisi.",
  code: "Codificare il caso",
  coding: "Codifica in corso…",
  codeFailed: "La codifica non è riuscita: {error}",
  noAccount: "Questo caso non ha alcuna osservazione da codificare.",
  unread: "Lasciate da parte, la loro registrazione non ha potuto essere letta: {events}.",
  download: "Scaricare il file da consegnare",
  readResults: "Leggere i risultati dello strumento…",
  resultsFailed: "Non è stato possibile leggere i risultati: {error}",
  profile: "Profilo {profile}",
  episodes: "Episodi:",
  field: "Campo",
  codes: "Codici",
  origin: "Secondo",
  basis: "Parole del testimone o motivo dell'ignoto",
  unknown: "sconosciuto",
  originSaid: "detto",
  originStated: "valore del testimone",
  originDrawn: "disegno"
} satisfies CaseAnalysisMessages
