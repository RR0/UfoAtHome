import type { BodyEditorMessages } from "./BodyEditorMessages.js"

export const bodyEditorMessages_fr: BodyEditorMessages = {
  body: "Corps",
  none: "Aucun corps pour le moment",
  deleteBody: "Supprimer le corps",
  addBody: "Ajouter un corps",
  addBodyHintView: "Là où le témoin regarde à cet instant",
  lookAtBody: "Le regarder",
  addBodyHint: "Représentant la forme « {shape} », là où la scène la dessine à cet instant",
  model: "Modèle 3D",
  primitives: "Formes de base",
  catalogue: "Catalogue",
  modelAdvanced: "Modèle depuis une adresse",
  modelUrl: "Adresse glTF/GLB",
  modelUrlHint: "Absolue, ou relative à ce sighting.json",
  modelTitle: "Nom du modèle",
  modelAuthor: "Auteur",
  modelLicense: "Licence",
  modelSource: "Provenance",
  modelIncomplete: "Pas dessiné tant que le nom et la licence du modèle manquent",
  modelFromCatalogue: "Du catalogue, par lequel l'enregistrement le nomme. Modifiez un champ et il devient l'adresse propre à cet enregistrement.",
  keyframes: "Images clés",
  zoomHint: "Pincez, ou Ctrl + molette, pour zoomer ; Maj + molette pour défiler",
  addKeyframe: "Ajouter une image clé à cet instant",
  atPlayhead: "À {t}",
  modelFixed: "Le modèle se choisit à l'ajout du corps : pour en changer, supprimez ce corps et ajoutez-en un avec l'autre modèle",
  keyframeHere: "Une image clé est ici : l'éditer la modifie",
  keyframeAdded: "Éditer ajoute une image clé ici",
  appearanceNote: "La couleur et l'albédo peignent les formes de base ; un modèle garde ses propres matériaux. La lumière propre est ce qu'il émet, éclairé ou non.",
  deleteKeyframe: "Supprimer cette image clé",
  pictureHint: "Sur l'image : glisser le corps le déplace, la molette le rapproche ou l'éloigne, les coins et les côtés le dimensionnent, la tige le tourne (avec Maj : haut et bas le cabrent, les côtés le font rouler).",
  notPlaced: "Pas dans la scène à cet instant",
  primitive: {
    ellipsoid: "Ellipsoïde", sphere: "Sphère", disc: "Disque", cylinder: "Cylindre", cone: "Cône",
    box: "Boîte", torus: "Tore", figure: "Silhouette humaine"
  }
}
