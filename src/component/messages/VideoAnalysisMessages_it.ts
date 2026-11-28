import type { VideoAnalysisMessages } from "./VideoAnalysisMessages.js"

export const videoAnalysisMessages_it = {
  heading: "Analisi video",
  file: "Video",
  from: "Da",
  to: "a",
  toHint: "La fine del tratto letto: la fine del video se vuoto.",
  polarity: "Punti",
  polarityLight: "più chiari di ciò che li circonda",
  polarityDark: "più scuri di ciò che li circonda",
  polarityHint: "Ciò che si cerca: un punto più chiaro del suo sfondo (una luce di notte, un punto caldo in termico bianco caldo, uno freddo in nero caldo) o più scuro (un uccello su un cielo chiaro).",
  objects: "Quanti oggetti?",
  objectsHint: "Quanti oggetti si cercano: si tengono altrettante tracce, le più lunghe. Vuoto: ogni traccia che dura.",
  tracked: "{count} oggetti seguiti",
  trackSeen: "{label}: visto in {seen} immagini su {frames}",
  analyse: "Analizza",
  stop: "Ferma",
  progress: "{done} immagini lette su {total}",
  summary: "{frames} immagini lette: {points} punti mobili per immagine in media, {most} al massimo",
  framePoints: "{count} punti mobili in questa immagine",
  failed: "Il video non ha potuto essere letto: ",
  hint: "Ogni immagine del tratto è letta così come è stata codificata, in questa pagina e da nessun'altra parte: non viene inviato nulla. In ognuna si cercano le piccole macchie che spiccano da ciò che le circonda e non c'erano un decimo di secondo prima: ciò che lo schermo disegna sopra l'immagine senza mai muoversi è scartato. Riproduci il video o spostati al suo interno per vederle cerchiate."
} satisfies VideoAnalysisMessages
