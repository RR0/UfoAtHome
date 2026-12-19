import type { BodyEditorMessages } from "./BodyEditorMessages.js"

export const bodyEditorMessages_es: BodyEditorMessages = {
  body: "Cuerpo",
  none: "Aún no hay cuerpos",
  deleteBody: "Eliminar el cuerpo",
  addBody: "Añadir un cuerpo",
  addBodyHintView: "Donde mira el testigo en este momento",
  lookAtBody: "Mirarlo",
  addBodyHint: "Representando la forma «{shape}», donde la escena la dibuja en este momento",
  model: "Modelo 3D",
  primitives: "Formas básicas",
  catalogue: "Catálogo",
  modelAdvanced: "Modelo desde una dirección",
  modelUrl: "Dirección glTF/GLB",
  modelUrlHint: "Absoluta, o relativa a este sighting.json",
  modelTitle: "Nombre del modelo",
  modelAuthor: "Autor",
  modelLicense: "Licencia",
  modelSource: "Procedencia",
  modelIncomplete: "No se dibuja mientras falten el nombre y la licencia del modelo",
  modelFromCatalogue: "Del catálogo, por el que la grabación lo nombra. Cambia un campo y pasa a ser la dirección propia de esta grabación.",
  keyframes: "Fotogramas clave",
  zoomHint: "Pellizque, o Ctrl + rueda, para ampliar; Mayús + rueda para desplazar",
  addKeyframe: "Añadir un fotograma clave en este instante",
  atPlayhead: "En {t}",
  modelFixed: "El modelo se elige al añadir el cuerpo: para cambiarlo, elimine este cuerpo y añada otro con el nuevo modelo",
  keyframeHere: "Aquí hay un fotograma clave: editar lo modifica",
  keyframeAdded: "Editar añade aquí un fotograma clave",
  appearanceNote: "El color y el albedo pintan las formas básicas; un modelo propio conserva sus materiales. La luz propia es la que emite, esté iluminado o no.",
  deleteKeyframe: "Eliminar este fotograma clave",
  pictureHint: "En la imagen: arrastrar el cuerpo lo desplaza, la rueda lo acerca o lo aleja, las esquinas y los lados lo dimensionan, el vástago lo gira (con Mayús: arriba y abajo lo cabecean, los lados lo hacen alabear).",
  notPlaced: "No está en la escena en este instante",
  primitive: {
    ellipsoid: "Elipsoide", sphere: "Esfera", disc: "Disco", cylinder: "Cilindro", cone: "Cono",
    box: "Caja", torus: "Toro", figure: "Silueta humana"
  }
}
