import type { BasisSourceMessages } from "../BasisInputElement.js"

export const basisSourceMessages_es: BasisSourceMessages = {
  field: "En qué se basa",
  kinds: {
    none: "Nada indicado",
    said: "Lo que dijo el testigo",
    document: "Un documento",
    picture: "Una foto del registro",
    tool: "Una herramienta"
  },
  interviewField: "Entrevista",
  segmentField: "Pasaje",
  documentField: "Título",
  atField: "Dónde (página, pregunta)",
  urlField: "Dirección",
  pictureField: "Foto",
  toolField: "Herramienta (IPACO, QGIS, un teodolito)",
  free: "Una hipótesis de trabajo no se basa en nada: es lo que dice esta base.",
  segmentUnnamed: "Turno de palabra {n}",
  openSaid: "Verlo en la entrevista",
  interviewOnly: "La entrevista del caso",
  incoherence: {
    "established-on-said": "Establecido es lo que no debe nada al relato, y este valor se apoya en lo que dijo el testigo: declarado, o deducido cuando se saca de ello."
  }
}
