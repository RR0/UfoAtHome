import type { VideoAnalysisMessages } from "./VideoAnalysisMessages.js"

export const videoAnalysisMessages_fr = {
  heading: "Analyse vidéo",
  file: "Vidéo",
  from: "De",
  to: "à",
  toHint: "La fin du passage lu : la fin de la vidéo si vide.",
  polarity: "Points",
  polarityLight: "plus clairs que ce qui les entoure",
  polarityDark: "plus sombres que ce qui les entoure",
  polarityHint: "Ce qui est cherché : un point plus clair que son fond (une lumière la nuit, un point chaud en thermique blanc chaud, un point froid en noir chaud) ou plus sombre (un oiseau sur un ciel clair).",
  objects: "Combien d'objets ?",
  objectsHint: "Combien d'objets sont cherchés : on garde autant de pistes, les plus longues. Vide : toute piste qui dure.",
  tracked: "{count} objets suivis",
  trackSeen: "{label} : vu dans {seen} images sur {frames}",
  analyse: "Analyser",
  stop: "Arrêter",
  progress: "{done} images lues sur {total}",
  summary: "{frames} images lues : {points} points mobiles par image en moyenne, {most} au plus",
  framePoints: "{count} points mobiles dans cette image",
  failed: "La vidéo n'a pas pu être lue : ",
  hint: "Chaque image du passage est lue telle qu'elle a été encodée, dans cette page et nulle part ailleurs : rien n'est envoyé. Dans chacune, on cherche les petites taches qui ressortent de leur entourage et n'y étaient pas un dixième de seconde plus tôt : ce que l'affichage dessine par-dessus l'image sans jamais bouger est écarté. Lisez la vidéo ou déplacez-vous dedans pour les voir cerclées."
} satisfies VideoAnalysisMessages
