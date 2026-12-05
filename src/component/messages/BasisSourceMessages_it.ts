import type { BasisSourceMessages } from "../BasisInputElement.js"

export const basisSourceMessages_it: BasisSourceMessages = {
  field: "Su che cosa si basa",
  kinds: {
    none: "Nulla indicato",
    said: "Ciò che ha detto il testimone",
    document: "Un documento",
    picture: "Una foto della registrazione",
    tool: "Uno strumento"
  },
  interviewField: "Intervista",
  segmentField: "Passaggio",
  documentField: "Titolo",
  atField: "Dove (pagina, domanda)",
  urlField: "Indirizzo",
  pictureField: "Foto",
  toolField: "Strumento (IPACO, QGIS, un teodolito)",
  free: "Un'ipotesi di lavoro non si basa su nulla: è ciò che dice questa base.",
  segmentUnnamed: "Turno di parola {n}",
  openSaid: "Vederlo nell'intervista",
  interviewOnly: "L'intervista del dossier",
  incoherence: {
    "established-on-said": "Accertato è ciò che non deve nulla al racconto, e questo valore poggia su ciò che il testimone ha detto: dichiarato, o dedotto quando ne è ricavato."
  }
}
