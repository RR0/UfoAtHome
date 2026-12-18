import { createHash } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

/**
 * The catalogue of 3D models as the site serves it: each model's address carries a mark of its content.
 *
 * Model files are cached for a week, while the catalogue is asked for again at each visit. Under an address that stays
 * the same, a model drawn again reached nobody who had seen the former one: the legs of Socorro's craft went on folding
 * through its flame for readers of the week before. Stated in the catalogue rather than added by the components, the
 * mark is followed by every version of them, on any page that embeds one.
 */
export class ModelIndex {

  /** @param dir The served directory of the models, holding their `index.json`. */
  constructor(private readonly dir: string) {
  }

  /** Marks each model's `file` with its content, in the served copy of the catalogue. */
  async stamp(): Promise<void> {
    const path = join(this.dir, "index.json")
    const index = JSON.parse(await readFile(path, "utf8")) as { models: { file: string }[] }
    for (const model of index.models) {
      const content = await readFile(join(this.dir, model.file))
      model.file += `?v=${createHash("sha256").update(content).digest("hex").slice(0, 12)}`
    }
    await writeFile(path, JSON.stringify(index))
  }
}
