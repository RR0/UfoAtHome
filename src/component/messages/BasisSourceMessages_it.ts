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
  fitted: "Adattato dall'autore di una lettura per mettere alla prova un'ipotesi: è da lì che viene, e non si basa su nient'altro.",
  segmentUnnamed: "Turno di parola {n}",
  openSaid: "Vederlo nell'intervista",
  interviewOnly: "L'intervista del dossier",
  incoherence: {
    "established-on-said": "Accertato è ciò che non deve nulla al racconto, e questo valore poggia su ciò che il testimone ha detto: dichiarato, o dedotto quando ne è ricavato.",
    "fitted-with-source": "Un valore adattato lo adatta l'autore di una lettura per mettere alla prova un'ipotesi, e non si basa su nient'altro: un valore che nomina una fonte è dichiarato, dedotto, misurato o supposto."
  }
}
