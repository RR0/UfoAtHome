import type { VideoAnalysisMessages } from "./VideoAnalysisMessages.js"

export const videoAnalysisMessages_es = {
  heading: "Análisis de vídeo",
  file: "Vídeo",
  from: "De",
  to: "a",
  toHint: "El final del tramo leído: el final del vídeo si está vacío.",
  polarity: "Puntos",
  polarityLight: "más claros que su entorno",
  polarityDark: "más oscuros que su entorno",
  polarityHint: "Lo que se busca: un punto más claro que su fondo (una luz de noche, un punto caliente en térmico blanco caliente, uno frío en negro caliente) o más oscuro (un pájaro sobre un cielo claro).",
  objects: "¿Cuántos objetos?",
  objectsHint: "Cuántos objetos se buscan: se conservan tantas pistas, las más largas. Vacío: toda pista que dure.",
  tracked: "{count} objetos seguidos",
  trackSeen: "{label}: visto en {seen} imágenes de {frames}",
  analyse: "Analizar",
  stop: "Detener",
  progress: "{done} imágenes leídas de {total}",
  summary: "{frames} imágenes leídas: {points} puntos móviles por imagen de media, {most} como máximo",
  framePoints: "{count} puntos móviles en esta imagen",
  failed: "No se pudo leer el vídeo: ",
  hint: "Cada imagen del tramo se lee tal como se codificó, en esta página y en ningún otro sitio: no se envía nada. En cada una se buscan las pequeñas manchas que destacan de su entorno y no estaban allí una décima de segundo antes: lo que la pantalla dibuja sobre la imagen sin moverse nunca se descarta. Reproduzca el vídeo o desplácese por él para verlas rodeadas."
} satisfies VideoAnalysisMessages
