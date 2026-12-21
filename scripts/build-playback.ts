import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { buildPlaybackAnnexes } from "../site/PlaybackAnnexes.js"

const folder = fileURLToPath(new URL("../public/demo-data/", import.meta.url))
const check = process.argv.includes("--check")
// Local experiments can live next to the demos. Never rewrite those while refreshing the catalogue.
const recordings = execFileSync("git", ["ls-files", "-z", "--", "*.json"], { cwd: folder, encoding: "utf8" }).split("\0")
const { surveyed, optimized, fullBytes, playbackBytes } = await buildPlaybackAnnexes(folder, { check, recordings })
console.log(`${optimized} of ${surveyed} recordings have smaller network surveys. ${fullBytes} bytes in full, ${playbackBytes} for playback (counted per recording).`)
