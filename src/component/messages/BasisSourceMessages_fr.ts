import type { BasisSourceMessages } from "../BasisInputElement.js"

export const basisSourceMessages_fr: BasisSourceMessages = {
  field: "Ce sur quoi elle repose",
  kinds: {
    none: "Rien de nommé",
    said: "Ce que le témoin a dit",
    document: "Un document",
    picture: "Une photo de l'enregistrement",
    tool: "Un outil"
  },
  interviewField: "Interview",
  segmentField: "Passage",
  documentField: "Titre",
  atField: "Où dedans (page, question)",
  urlField: "Adresse",
  pictureField: "Photo",
  toolField: "Outil (IPACO, QGIS, un théodolite)",
  fitted: "Ajustée par l'auteur d'une lecture pour tester une hypothèse : c'est de là qu'elle vient, et elle ne repose sur rien d'autre.",
  segmentUnnamed: "Tour de parole {n}",
  openSaid: "Voir dans l'interview",
  interviewOnly: "L'interview du dossier",
  incoherence: {
    "established-on-said": "Une valeur établie ne doit rien au récit, et celle-ci repose sur ce que le témoin a dit : elle est déclarée, ou déduite quand elle en est tirée.",
    "fitted-with-source": "Une valeur ajustée l'est par l'auteur d'une lecture pour tester une hypothèse, et ne repose sur rien d'autre : une valeur qui nomme une source est déclarée, déduite, mesurée ou supposée."
  }
}
