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
  fitted: "Ajustado por el autor de una lectura para poner a prueba una hipótesis: de ahí viene, y no se basa en nada más.",
  segmentUnnamed: "Turno de palabra {n}",
  openSaid: "Verlo en la entrevista",
  interviewOnly: "La entrevista del caso",
  incoherence: {
    "established-on-said": "Establecido es lo que no debe nada al relato, y este valor se apoya en lo que dijo el testigo: declarado, o deducido cuando se saca de ello.",
    "fitted-with-source": "Un valor ajustado lo ajusta el autor de una lectura para poner a prueba una hipótesis, y no se basa en nada más: un valor que nombra una fuente es declarado, deducido, medido o supuesto."
  }
}
