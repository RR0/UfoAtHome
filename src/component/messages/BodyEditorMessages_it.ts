import type { BodyEditorMessages } from "./BodyEditorMessages.js"

export const bodyEditorMessages_it: BodyEditorMessages = {
  body: "Corpo",
  none: "Nessun corpo per ora",
  deleteBody: "Elimina il corpo",
  addBody: "Aggiungi un corpo",
  addBodyHintView: "Dove guarda il testimone in questo momento",
  lookAtBody: "Guardalo",
  addBodyHint: "In rappresentanza della forma «{shape}», dove la scena la disegna in questo momento",
  model: "Modello 3D",
  primitives: "Forme di base",
  catalogue: "Catalogo",
  modelAdvanced: "Modello da un indirizzo",
  modelUrl: "Indirizzo glTF/GLB",
  modelUrlHint: "Assoluto, o relativo a questo sighting.json",
  modelTitle: "Nome del modello",
  modelAuthor: "Autore",
  modelLicense: "Licenza",
  modelSource: "Provenienza",
  modelIncomplete: "Non disegnato finché mancano il nome e la licenza del modello",
  modelFromCatalogue: "Dal catalogo, con cui la registrazione lo nomina. Modifica un campo e diventa l'indirizzo proprio di questa registrazione.",
  keyframes: "Fotogrammi chiave",
  zoomHint: "Pizzicate, o Ctrl + rotella, per ingrandire; Maiusc + rotella per scorrere",
  addKeyframe: "Aggiungi un fotogramma chiave a questo istante",
  atPlayhead: "A {t}",
  modelFixed: "Il modello si sceglie quando si aggiunge il corpo: per cambiarlo, elimina questo corpo e aggiungine uno con l'altro modello",
  keyframeHere: "Qui c'è un fotogramma chiave: modificarlo lo cambia",
  keyframeAdded: "Modificare aggiunge qui un fotogramma chiave",
  appearanceNote: "Il colore e l'albedo dipingono le forme di base; un modello proprio conserva i suoi materiali. La luce propria è quella che emette, illuminato o no.",
  deleteKeyframe: "Elimina questo fotogramma chiave",
  pictureHint: "Sull'immagine: trascinare il corpo lo sposta, la rotellina lo avvicina o lo allontana, gli angoli e i lati lo dimensionano, lo stelo lo ruota (con Maiusc: su e giù lo fanno beccheggiare, i lati lo fanno rollare).",
  notPlaced: "Non è nella scena in questo istante",
  primitive: {
    ellipsoid: "Ellissoide", sphere: "Sfera", disc: "Disco", cylinder: "Cilindro", cone: "Cono",
    box: "Scatola", torus: "Toro", figure: "Sagoma umana"
  }
}
