import type { CaseAnalysisMessages } from "./CaseAnalysisMessages.js"

export const caseAnalysisMessages_fr = {
  heading: "Analyse du dossier",
  intro: "Ce qui porte sur tout le dossier : ses lectures comparées, les hypothèses pesées, ce qu'en font les outils de vos modules, et son rapport.",
  empty: "Rien à analyser pour l'instant : ce dossier n'a aucune lecture, et aucun module n'apporte d'outil d'analyse.",
  code: "Coder le dossier",
  coding: "Codage en cours…",
  codeFailed: "Le codage a échoué : {error}",
  noAccount: "Ce dossier n'a aucune observation à coder.",
  unread: "Laissées de côté, leur enregistrement n'a pas pu être lu : {events}.",
  download: "Télécharger le fichier à transmettre",
  readResults: "Lire les résultats de l'outil…",
  resultsFailed: "Les résultats n'ont pas pu être lus : {error}",
  profile: "Profil {profile}",
  episodes: "Épisodes :",
  field: "Champ",
  codes: "Codes",
  origin: "D'après",
  basis: "Mots du témoin ou raison de l'inconnu",
  unknown: "inconnu",
  originSaid: "dit",
  originStated: "valeur du témoin",
  originDrawn: "dessin"
} satisfies CaseAnalysisMessages
