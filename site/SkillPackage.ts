import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { strToU8, zipSync } from "fflate"
import { RecordingSkill } from "../src/engine/narrative/RecordingSkill.js"

/**
 * The "recording a sighting" skill, as a folder an AI assistant can load: its instructions
 * (SKILL.md), the schema and an example to work against, and a validator that needs nothing but
 * Python.
 *
 * Published because it is how recordings actually get made: the documents of a case handed to a
 * model, which writes the file. A model pointed at the format page alone gets most of it right; what
 * it gets wrong is what the page cannot say — how to go from a report to angles, what to mark as
 * assumed, what to check before handing the file over. That is the method below, and it is the
 * part an assistant does not bring with it.
 *
 * Its text is not written here: it is RecordingSkill's, the same statement the editor's drafting
 * button sends, so what an assistant is told and what the button is told cannot drift apart.
 */
export class SkillPackage {

  static readonly NAME = "ufoathome-recording"

  constructor(private readonly root: string, private readonly version: string) {
  }

  /** The files of the skill's folder, by path inside it. */
  async files(): Promise<Record<string, string>> {
    return {
      "SKILL.md": this.skill(),
      "references/sighting.schema.json": await readFile(join(this.root, "src", "generated", "sighting.schema.json"), "utf8"),
      "references/example-minimal.json": await readFile(join(this.root, "public", "demo-data", "example-minimal.json"), "utf8"),
      "scripts/validate.py": await readFile(join(this.root, "site", "skill", "validate.py"), "utf8")
    }
  }

  /** The folder as a zip whose single top-level directory is the skill, which is what an assistant
   * that installs skills from a file expects. */
  async zip(): Promise<Uint8Array> {
    const files = await this.files()
    return zipSync(Object.fromEntries(Object.entries(files)
      .map(([path, text]) => [`${SkillPackage.NAME}/${path}`, strToU8(text)])))
  }

  private skill(): string {
    return `---
name: ${SkillPackage.NAME}
description: Build a UFO@home recording (the sighting JSON file replayed at ufoathome.org) from the documents of a UFO/UAP sighting case, such as reports, questionnaires, statements, sketches, maps and photos of the place. Use when asked to reconstruct, simulate, replay or model what an observer saw for UFO@home, or to write or fix a sighting.json / observer-*.json file.
---

${RecordingSkill.text(this.version)}`
  }
}
