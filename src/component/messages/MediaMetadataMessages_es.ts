import type { MediaMetadataMessages } from "./MediaMetadataMessages.js"

export const mediaMetadataMessages_es = {
  heading: "Metadatos del archivo",
  hint: "Todo lo que el archivo dice de sí mismo: el aparato, el programa, las fechas, el lugar, y cómo se hizo la imagen cuando el archivo lo dice (Content Credentials, tipo de fuente digital IPTC). Nada aquí prueba que una imagen sea auténtica o falsa: cualquiera puede escribir estos campos, y la mayoría de las imágenes que pasaron por una red social han perdido los suyos.",
  loading: "Leyendo los metadatos del archivo…",
  unreadable: "No se pudieron leer los metadatos del archivo: {error}",
  nothing: "El archivo no contiene metadatos.",
  all: "Todos los metadatos ({count} campos)",
  signals: {
    generated: "El archivo dice que esta imagen fue generada por un modelo o un algoritmo ({detail}).",
    composite: "El archivo dice que esta imagen está hecha de partes, algunas generadas o sintéticas ({detail}).",
    generatorNamed: "Un campo del archivo nombra un generador de imágenes o vídeos: {detail}.",
    editedWith: "Editada con {detail}: editada no significa necesariamente alterada.",
    reencoded: "Recodificada ({detail}): no es el archivo tal como lo escribió el aparato.",
    contentCredentials: "El archivo lleva Content Credentials (C2PA), sin comprobar aquí su firma{detail}.",
    capture: "El archivo dice que esta imagen fue tomada por una cámara ({detail}).",
    camera: "Tomada con {detail}, según el archivo.",
    noCamera: "Ningún campo nombra el aparato que la tomó: metadatos eliminados (red social, captura de pantalla) tanto como una imagen fabricada."
  },
  groups: {
    file: "Archivo", exif: "EXIF", xmp: "XMP", iptc: "IPTC", icc: "Perfil de color (ICC)", gps: "Posición (GPS)", png: "PNG", pngtext: "Texto PNG",
    mpf: "Multiimagen", photoshop: "Photoshop", makernotes: "Notas del fabricante", composite: "Calculado", thumbnail: "Miniatura", jfif: "JFIF",
    riff: "RIFF", gif: "GIF", container: "Contenedor", tags: "Etiquetas", provenance: "Procedencia (C2PA, IPTC)", "video-track": "Pista de vídeo {n}", "audio-track": "Pista de audio {n}", pngfile: "Archivo PNG"
  }
} satisfies MediaMetadataMessages
