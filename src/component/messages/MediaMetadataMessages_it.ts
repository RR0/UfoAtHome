import type { MediaMetadataMessages } from "./MediaMetadataMessages.js"

export const mediaMetadataMessages_it = {
  heading: "Metadati del file",
  hint: "Tutto ciò che il file dice di sé: l'apparecchio, il programma, le date, il luogo, e come è stata fatta l'immagine quando il file lo dice (Content Credentials, tipo di fonte digitale IPTC). Niente qui prova che un'immagine sia autentica o falsa: chiunque può scrivere questi campi, e la maggior parte delle immagini passate da un social network ha perso i propri.",
  loading: "Lettura dei metadati del file…",
  unreadable: "Non è stato possibile leggere i metadati del file: {error}",
  nothing: "Il file non contiene metadati.",
  all: "Tutti i metadati ({count} campi)",
  signals: {
    generated: "Il file dice che questa immagine è stata generata da un modello o da un algoritmo ({detail}).",
    composite: "Il file dice che questa immagine è composta di parti, alcune generate o sintetiche ({detail}).",
    generatorNamed: "Un campo del file nomina un generatore di immagini o video: {detail}.",
    editedWith: "Modificata con {detail}: modificata non vuol dire per forza alterata.",
    reencoded: "Ricodificata ({detail}): non è il file come l'ha scritto l'apparecchio.",
    contentCredentials: "Il file porta Content Credentials (C2PA), la cui firma non è verificata qui{detail}.",
    capture: "Il file dice che questa immagine è stata ripresa da una fotocamera ({detail}).",
    camera: "Ripresa con {detail}, secondo il file.",
    noCamera: "Nessun campo nomina l'apparecchio che l'ha ripresa: metadati rimossi (social network, schermata) quanto un'immagine fabbricata."
  },
  groups: {
    file: "File", exif: "EXIF", xmp: "XMP", iptc: "IPTC", icc: "Profilo colore (ICC)", gps: "Posizione (GPS)", png: "PNG", pngtext: "Testo PNG",
    mpf: "Multi-immagine", photoshop: "Photoshop", makernotes: "Note del produttore", composite: "Calcolato", thumbnail: "Miniatura", jfif: "JFIF",
    riff: "RIFF", gif: "GIF", container: "Contenitore", tags: "Etichette", provenance: "Provenienza (C2PA, IPTC)", "video-track": "Traccia video {n}", "audio-track": "Traccia audio {n}", pngfile: "File PNG"
  }
} satisfies MediaMetadataMessages
