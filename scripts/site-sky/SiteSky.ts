/**
 * Photographs the sky behind the head of the site's pages: one place and one gaze over the sea, by day (light mode) and by night (dark
 * mode). Real frames of the simulation, taken turning round and laid side by side on a cylinder, cut at the horizon: the bottom edge of
 * the sky and the top edge of the sea ARE the horizon, and the page lays it on its first separation (see `.hero` in site/style.css). Each section of the site
 * looks another way in the same panorama (see SkyGaze), so that going from one to the next turns the head.
 *
 * Run with (outside the sandbox: Chrome needs its own sockets; `cwebp` must be installed):
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright-core npx tsx scripts/site-sky/SiteSky.ts [day|night]
 */
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createServer } from "vite"
import { ImageProjection } from "../../src/engine/instrument/ImageProjection.js"
import { PngPixels } from "../PngPixels.js"

type SkyName = "day" | "night"

/** How one of the two skies is taken. */
interface SkyTaking {
  time: string
  /** Up and down, degrees: what is asked of the plain lens, and what the phone's own has. Both are straight (rectilinear). */
  fovDeg: number
  /** What the recording says besides. */
  extra: object
}

interface Frame {
  headingDeg: number
  width: number
  height: number
  rgba: Uint8Array
}

const RAD = Math.PI / 180

class SiteSky {

  static readonly CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  static readonly SIZE = { width: 2560, height: 1440 }
  static readonly TIMEOUT_MS = 30_000
  /** Left for the scene to be whole. */
  static readonly SETTLE_MS = 5000
  /** How many scenes are drawn at a time. */
  static readonly AT_ONCE = 4
  /** In the Atlantic north of the Canary Islands: nothing but water all round. Looking north, the witness has the midday Sun behind
   * them, so the clouds ahead are lit from the front, and Polaris ahead by night. */
  static readonly PLACE = { lat: 29.6, lng: -16 }
  /** 15 August 2023, the eve of a new Moon. */
  static readonly SKIES: Record<SkyName, SkyTaking> = {
    day: { time: "2023-08-15T14:00", fovDeg: 60, extra: { instrument: "rectilinear-lens" } },
    // As the last of dusk leaves the north-west, through a phone held still for a moment: it gathers more stars, and more of the
    // dusk's colours, than the eye.
    night: {
      time: "2023-08-15T21:54", fovDeg: 2 * Math.atan(0.5) / RAD,
      extra: { instrument: "phone-landscape", exposureSeconds: 0.35, lightPollution: 22 }
    }
  }
  /** From the south-west, by the north, to the south-east. */
  static readonly FROM_DEG = 215
  static readonly SPAN_DEG = 260
  static readonly FRAMES = 11
  static readonly PITCH_DEG = 13
  /** How high the panorama goes, and its scale. */
  static readonly TOP_DEG = 34
  static readonly PX_PER_DEG = 21
  /** How far below the horizon the sea goes. */
  static readonly BOTTOM_DEG = 8
  /** Half the width over which a frame gives way to the next. */
  static readonly FEATHER_DEG = 4

  private readonly root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..")

  private static headingOf(frame: number): number {
    return SiteSky.FROM_DEG + SiteSky.SPAN_DEG * frame / (SiteSky.FRAMES - 1)
  }

  /** One way looked in, held: a single recording turning from one to the next left the stars trailing. */
  recording(name: SkyName, headingDeg: number): object {
    const day = name === "day"
    const sky = SiteSky.SKIES[name]
    const cloudLayers = day ? [
      { id: "low", type: "cumulus", baseM: 1300, thicknessM: 700, coverage: 0.1, sizeM: 1500, density: 1, darkness: 0.05, seed: 42 },
      { id: "high", type: "cirrus", baseM: 8500, thicknessM: 400, coverage: 0.15, sizeM: 2600, density: 0.3, seed: 31 }
    ] : []
    return {
      version: 5, id: `site-sky-${name}`, time: sky.time, utcOffsetHours: 1, durationSeconds: 10, ...sky.extra,
      place: { locations: [SiteSky.PLACE] },
      weatherTrack: {
        keyframes: [{
          t: 0, weather: {
            cloudLayers, cloudCover: day ? 0.1 : 0, cloudDarkness: 0.05, precipitationType: "none", precipitationIntensity: 0,
            windDirectionDeg: 320, windSpeed: 0, storm: false
          }
        }]
      },
      timeline: { keyframes: [{ t: 0, shapes: [] }], order: [], groups: [] },
      observerTrack: {
        keyframes: [{ t: 0, pose: { ...SiteSky.PLACE, elevationM: 3, headingDeg: headingDeg % 360, pitchDeg: SiteSky.PITCH_DEG, fovDeg: sky.fovDeg } }]
      },
      soundTrack: { keyframes: [] },
      decor: []
    }
  }

  async run(names: SkyName[]): Promise<void> {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright-core")
    // No watching: an edit made meanwhile elsewhere in the tree would reload the page under the photograph.
    const server = await createServer({ root: this.root, server: { port: 0, host: "127.0.0.1", hmr: false, watch: null }, logLevel: "error" })
    await server.listen()
    const origin = `http://127.0.0.1:${(server.httpServer!.address() as { port: number }).port}`
    const browser = await chromium.launch({ executablePath: SiteSky.CHROME, headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] })
    const work = mkdtempSync(path.join(tmpdir(), "site-sky-"))
    try {
      for (const name of names) {
        const frames: Frame[] = []
        for (let i = 0; i < SiteSky.FRAMES; i += SiteSky.AT_ONCE) {
          const headings = Array.from({ length: Math.min(SiteSky.AT_ONCE, SiteSky.FRAMES - i) }, (_, k) => SiteSky.headingOf(i + k))
          frames.push(...await Promise.all(headings.map(heading => this.photograph(browser, origin, name, heading))))
        }
        this.write(name, this.panorama(frames, name), work)
      }
    } finally {
      await browser.close()
      await server.close()
      rmSync(work, { recursive: true })
    }
  }

  private async photograph(browser: any, origin: string, name: SkyName, headingDeg: number): Promise<Frame> {
    const page = await browser.newPage({ viewport: { width: SiteSky.SIZE.width, height: SiteSky.SIZE.height + 300 }, deviceScaleFactor: 1 })
    page.on("pageerror", (error: Error) => console.error(`${name}: ${error.message}`))
    try {
      await page.route((url: URL) => url.pathname === "/site-sky.json", (route: any) => route.fulfill({ json: this.recording(name, headingDeg) }))
      await page.goto(`${origin}/scripts/share-cards/capture.html?src=/site-sky.json`)
      await page.addStyleTag({ content: `#stage { width: ${SiteSky.SIZE.width}px !important; height: ${SiteSky.SIZE.height}px !important }` })
      await page.waitForFunction(`window.__stage?.scene?.shadowRoot?.getElementById("scene-loader")?.hidden === true`, null,
        { timeout: SiteSky.TIMEOUT_MS, polling: 500 })
      await page.waitForTimeout(SiteSky.SETTLE_MS)
      const clip = await page.evaluate(`(() => {
        const box = window.__stage.scene.shadowRoot.getElementById("frame").getBoundingClientRect()
        return { x: Math.ceil(box.x), y: Math.ceil(box.y), width: Math.floor(box.width), height: Math.floor(box.height) }
      })()`)
      const png: Buffer = await page.screenshot({ type: "png", clip })
      return { headingDeg, ...PngPixels.decode(new Uint8Array(png).buffer) }
    } finally {
      await page.close()
    }
  }

  /** The frames laid on one cylinder: a column is an azimuth, a row a height above the horizon. */
  private panorama(frames: Frame[], name: SkyName): { width: number, height: number, rgb: Uint8Array } {
    const width = SiteSky.SPAN_DEG * SiteSky.PX_PER_DEG
    const height = (SiteSky.TOP_DEG + SiteSky.BOTTOM_DEG) * SiteSky.PX_PER_DEG
    const rgb = new Uint8Array(width * height * 3)
    const projection = new ImageProjection("rectilinear", frames[0].height, SiteSky.SKIES[name].fovDeg)
    const step = SiteSky.SPAN_DEG / (SiteSky.FRAMES - 1)
    for (let column = 0; column < width; column++) {
      const along = (column + 0.5) / SiteSky.PX_PER_DEG / step
      const before = Math.min(Math.floor(along), frames.length - 2)
      // Past the middle between two frames, the next one's: with a short passage from one to the other.
      const passage = SiteSky.FEATHER_DEG / step
      const share = Math.min(1, Math.max(0, (along - before - 0.5 + passage) / (2 * passage)))
      for (let row = 0; row < height; row++) {
        const altitude = (SiteSky.TOP_DEG - (row + 0.5) / SiteSky.PX_PER_DEG) * RAD
        const azimuth = SiteSky.FROM_DEG + (column + 0.5) / SiteSky.PX_PER_DEG
        const at = (row * width + column) * 3
        for (const [frame, weight] of [[frames[before], 1 - share], [frames[before + 1], share]] as [Frame, number][]) {
          if (weight > 0) this.add(rgb, at, frame, weight, projection, (azimuth - frame.headingDeg) * RAD, altitude)
        }
      }
    }
    return { width, height, rgb }
  }

  /** Adds to a pixel of the panorama what a frame shows that way, between its four nearest pixels. */
  private add(rgb: Uint8Array, at: number, frame: Frame, weight: number, projection: ImageProjection, turn: number, altitude: number): void {
    const level = Math.cos(altitude) * Math.cos(turn)
    const pitch = SiteSky.PITCH_DEG * RAD
    const point = projection.offsetPx({
      across: Math.cos(altitude) * Math.sin(turn),
      up: Math.sin(altitude) * Math.cos(pitch) - level * Math.sin(pitch),
      ahead: level * Math.cos(pitch) + Math.sin(altitude) * Math.sin(pitch)
    })!
    const x = frame.width / 2 + point.x - 0.5
    const y = frame.height / 2 - point.y - 0.5
    const left = Math.floor(x), top = Math.floor(y)
    if (left < 0 || top < 0 || left + 1 >= frame.width || top + 1 >= frame.height) throw new Error("A frame does not reach as far as the panorama asks")
    const right = x - left, below = y - top
    for (let channel = 0; channel < 3; channel++) {
      const sample = (dx: number, dy: number) => frame.rgba[((top + dy) * frame.width + left + dx) * 4 + channel]
      const value = (sample(0, 0) * (1 - right) + sample(1, 0) * right) * (1 - below) + (sample(0, 1) * (1 - right) + sample(1, 1) * right) * below
      rgb[at + channel] += Math.round(value * weight)
    }
  }

  private write(name: SkyName, picture: { width: number, height: number, rgb: Uint8Array }, work: string): void {
    const ppm = path.join(work, `${name}.ppm`)
    writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${picture.width} ${picture.height}\n255\n`), picture.rgb]))
    const horizon = SiteSky.TOP_DEG * SiteSky.PX_PER_DEG
    for (const [part, top, height] of [["sky", 0, horizon], ["sea", horizon, picture.height - horizon]] as [string, number, number][]) {
      const out = path.join(this.root, "site", "assets", "sky", `${name}-${part}.webp`)
      execFileSync("cwebp", ["-quiet", "-q", "84", "-sharp_yuv", "-m", "6", "-crop", "0", String(top), String(picture.width), String(height), ppm, "-o", out])
      // What the style sheet holds of it, seen until the picture is there.
      execFileSync("cwebp", ["-quiet", "-q", "70", "-resize", "160", "0", out, "-o", out.replace(".webp", "-preview.webp")])
      console.log(`${path.relative(this.root, out)} ${picture.width}x${height} (${Math.round(statSync(out).size / 1024)} KB)`)
    }
  }
}

const asked = process.argv.slice(2) as SkyName[]
await new SiteSky().run(asked.length > 0 ? asked : ["day", "night"])
// Vite keeps something open after its server is closed.
process.exit(0)
