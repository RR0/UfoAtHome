import type { MediaMetadataMessages } from "./MediaMetadataMessages.js"

export const mediaMetadataMessages_fr = {
  heading: "Métadonnées du fichier",
  hint: "Tout ce que le fichier dit de lui-même : l'appareil, le logiciel, les dates, le lieu, et comment l'image a été faite quand le fichier le dit (Content Credentials, type de source numérique IPTC). Rien ici ne prouve qu'une image est authentique ou truquée : ces champs peuvent être écrits par n'importe qui, et la plupart des images passées par un réseau social ont perdu les leurs.",
  loading: "Lecture des métadonnées du fichier…",
  unreadable: "Les métadonnées du fichier n'ont pas pu être lues : {error}",
  nothing: "Le fichier ne contient aucune métadonnée.",
  all: "Toutes les métadonnées ({count} champs)",
  signals: {
    generated: "Le fichier dit que cette image a été générée par un modèle ou un algorithme ({detail}).",
    composite: "Le fichier dit que cette image est faite de morceaux, dont certains générés ou synthétiques ({detail}).",
    generatorNamed: "Un champ du fichier nomme un générateur d'images ou de vidéos : {detail}.",
    editedWith: "Retouchée avec {detail} : retouchée n'est pas forcément altérée.",
    reencoded: "Réencodée ({detail}) : ce n'est pas le fichier tel que l'appareil l'a écrit.",
    contentCredentials: "Le fichier porte des Content Credentials (C2PA), leur signature n'étant pas vérifiée ici{detail}.",
    capture: "Le fichier dit que cette image a été prise par un appareil ({detail}).",
    camera: "Prise avec {detail}, d'après le fichier.",
    noCamera: "Aucun champ ne nomme l'appareil qui l'a prise : des métadonnées retirées (réseau social, capture d'écran) autant qu'une image fabriquée."
  },
  groups: {
    file: "Fichier", exif: "EXIF", xmp: "XMP", iptc: "IPTC", icc: "Profil de couleur (ICC)", gps: "Position (GPS)", png: "PNG", pngtext: "Texte PNG",
    mpf: "Multi-image", photoshop: "Photoshop", makernotes: "Notes du fabricant", composite: "Calculé", thumbnail: "Vignette", jfif: "JFIF",
    riff: "RIFF", gif: "GIF", container: "Conteneur", tags: "Étiquettes", provenance: "Provenance (C2PA, IPTC)", "video-track": "Piste vidéo {n}", "audio-track": "Piste audio {n}", pngfile: "Fichier PNG"
  }
} satisfies MediaMetadataMessages
