/** Regenerate the matched views of the Zond 4 stage with node --import tsx scripts/build-reentry-demos.ts. */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { buildPlaybackAnnexes } from "../site/PlaybackAnnexes.js"
import { Instruments } from "../src/engine/instrument/Instrument.js"
import type { SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"

const directory = new URL("../public/demo-data/", import.meta.url)
const original: SightingRecordingJson = JSON.parse(readFileSync(new URL("sky-test-reentry.json", directory), "utf8"))
const phone = Instruments.byId("phone-landscape")
const field = Instruments.fieldOfViewDeg(phone)
const comparison = {
  fr: "Comparez le même passage depuis Owensboro, à champ vertical constant de 53°. La vue à l’œil nu suit les fragments sans zoom. Les deux autres vues simulent un téléphone moderne à f/1,8 et 1 600 ISO. Chaque image vidéo expose pendant 1/60 s et chaque photo pendant 1/2 s. Ces réglages sont hypothétiques et l’éclat des traînées reste incertain.",
  en: "Compare the same pass from Owensboro at a fixed 53° vertical field. The naked eye follows the fragments without zooming. The two camera views simulate a modern phone at f/1.8 and ISO 1600. Each video frame exposes for 1/60 s and each photograph for 1/2 s. These settings are hypothetical and the brightness of the trails is uncertain.",
  es: "Compare el mismo paso desde Owensboro con un campo vertical fijo de 53°. A simple vista se siguen los fragmentos sin zoom. Las dos cámaras simulan un móvil moderno a f/1,8 y 1600 ISO. Cada fotograma se expone durante 1/60 s y cada foto durante 1/2 s. Los ajustes son hipotéticos y el brillo de las estelas es incierto.",
  it: "Confrontate lo stesso passaggio da Owensboro con un campo verticale fisso di 53°. A occhio nudo si seguono i frammenti senza zoom. Le due riprese simulano uno smartphone moderno a f/1,8 e 1600 ISO. Ogni fotogramma è esposto per 1/60 s e ogni foto per 1/2 s. Le impostazioni sono ipotetiche e la luminosità delle scie è incerta."
}

const recordings: string[] = []
for (const [view, seconds] of [["eye", undefined], ["video", 1 / 60], ["photo", 1 / 2]] as const) {
  const recording = structuredClone(original)
  recording.id = "sky-test-reentry-" + view
  recording.description = comparison
  delete recording.image
  for (const { pose } of recording.observerTrack!.keyframes) pose.fovDeg = field
  if (seconds !== undefined) {
    recording.instrument = phone.id
    recording.exposureSeconds = seconds
    recording.iso = 1600
  }
  const filename = recording.id + ".json"
  recordings.push(filename)
  writeFileSync(new URL(filename, directory), JSON.stringify(recording, null, 2) + "\n")
}

await buildPlaybackAnnexes(fileURLToPath(directory), { recordings })
