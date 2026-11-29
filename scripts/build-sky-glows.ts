import { writeFileSync, mkdirSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { MilkyWay } from "../src/engine/astronomy/MilkyWay.js"
import { ZodiacalLight } from "../src/engine/astronomy/ZodiacalLight.js"
import { GlowMapFile } from "../src/engine/astronomy/GlowMapFile.js"

/**
 * Makes the maps of the two glows the site ships (src/assets/sky-glows.bin.gz, see GlowMapFile): every line of sight of MilkyWay and of
 * ZodiacalLight walked here once, so that no page walks them again. To be run again whenever either model changes;
 * test/scripts/GlowMapFile.test.ts says when one has and this was not.
 *
 *   npm run build:sky-glows
 */
const TARGET = "src/assets/sky-glows.bin.gz"

const started = performance.now()
const galaxy = new MilkyWay()
galaxy.walk(MilkyWay.LATITUDE_STEPS)
const dust = new ZodiacalLight()
dust.walk(ZodiacalLight.LATITUDE_STEPS)
mkdirSync("src/assets", { recursive: true })
const packed = gzipSync(Buffer.from(GlowMapFile.encode({ galaxy, dust })), { level: 9 })
writeFileSync(TARGET, packed)
console.log(`${galaxy.map.length + dust.map.length} lines of sight in ${Math.round(performance.now() - started)} ms, ${(packed.length / 1024).toFixed(1)} kB`)
