import type { CropsMessages } from "./CropsMessages.js"

export const cropsMessages_it = {
  title: "Campi",
  hint: "Lo stato dei campi di cereali intorno al testimone, quando lo dice un racconto, una foto o un'indagine. Altrimenti la scena lo suppone in base alla data. I campi provengono dal registro francese (Francia, dal 2010 al 2024): altrove questa impostazione non cambia nulla.",
  stage: "Stato dei cereali",
  supposed: "supposto in base alla data",
  stages: { green: "verdi", turning: "in via di ingiallimento", ripe: "maturi", harvested: "mietuti" }
} satisfies CropsMessages
