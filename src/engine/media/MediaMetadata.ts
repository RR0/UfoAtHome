/**
 * What a picture's or a video's own file says of itself: its metadata, every field the file holds, and what in them says how the picture
 * was made. Nothing here proves a picture genuine or fake: a camera's fields can be written by anyone, and most pictures that went through a
 * social network have lost theirs. What is said is what the file says, and a warning when it says it was generated or made up of parts.
 */

/** One field of a file's metadata, as the file has it: its name, and its value written out. */
export interface MetadataEntry {
  key: string
  value: string
}

/** The fields of one kind of metadata (EXIF, XMP, a video's tags, its tracks…), as a reader found them. */
export interface MetadataGroup {
  /** What kind of metadata it is, as the reader names it ("exif", "xmp", "video", "content-credentials"…). */
  name: string
  entries: MetadataEntry[]
}

/**
 * What a file's bytes hold that its metadata readers may not say: Content Credentials (C2PA, in a JUMBF box), the IPTC digital source types
 * written in it (in XMP or in a C2PA manifest), and the text an image generator leaves (a PNG's "parameters"). Found by looking for their
 * markers in the bytes, not by parsing what holds them: what is found is said, its signature not checked.
 */
export interface EmbeddedMarks {
  /** Whether the file carries a C2PA manifest (a JUMBF box labelled "c2pa"). */
  contentCredentials: boolean
  /** The IPTC digital source types named anywhere in it (the last part of their address, "trainedAlgorithmicMedia"…). */
  digitalSourceTypes: string[]
  /** The software a C2PA manifest says made or changed the file (its claim_generator, softwareAgent): readable text found after those keys. */
  agents: string[]
}

/**
 * What a file says of how its picture was made, for a reader: a warning when it says it was generated or composed, information otherwise.
 *
 * - `generated`: a digital source type of media made by a trained model, or by an algorithm (IPTC "trainedAlgorithmicMedia",
 *   "algorithmicMedia");
 * - `composite`: made up of parts, some generated or synthetic ("compositeWithTrainedAlgorithmicMedia", "compositeSynthetic");
 * - `generatorNamed`: a field names an image or video generator (Midjourney, DALL·E, Stable Diffusion, Sora, Runway…);
 * - `editedWith`: a field names editing software (Photoshop, After Effects, DaVinci Resolve…): edited, not necessarily altered;
 * - `reencoded`: re-encoded by a tool that leaves its name (FFmpeg's Lavf, HandBrake): copied or converted, not as the camera wrote it;
 * - `contentCredentials`: Content Credentials are there (their signature not checked here);
 * - `capture`: said to be a capture by a camera ("digitalCapture");
 * - `camera`: the make and model of the device that took it;
 * - `noCamera`: no field names a device: a picture stripped of its metadata (a social network, a screenshot) as much as a made one.
 */
export type MetadataSignalKind = "generated" | "composite" | "generatorNamed" | "editedWith" | "reencoded" | "contentCredentials" | "capture" | "camera" | "noCamera"

export interface MetadataSignal {
  kind: MetadataSignalKind
  level: "warning" | "info"
  /** What the file says that gives it: the value found, and where. */
  detail: string
}

/** What was read of a file: its metadata by kind, and what they say of how it was made. */
export interface MediaMetadataResult {
  groups: MetadataGroup[]
  signals: MetadataSignal[]
}

export class MediaMetadata {
  /** The IPTC digital source types that say a picture was generated, or made up of generated parts (https://cv.iptc.org/newscodes/digitalsourcetype/). */
  static readonly GENERATED_SOURCES = ["trainedAlgorithmicMedia", "algorithmicMedia"] as const
  static readonly COMPOSITE_SOURCES = ["compositeWithTrainedAlgorithmicMedia", "compositeSynthetic"] as const
  static readonly CAPTURE_SOURCES = ["digitalCapture"] as const

  /** Names of image and video generators as they appear in files they write, lower case. */
  static readonly GENERATORS = [
    "midjourney", "dall-e", "dall·e", "dalle", "openai", "chatgpt", "stable diffusion", "stablediffusion", "stability ai", "sdxl", "comfyui",
    "automatic1111", "invokeai", "novelai", "adobe firefly", "firefly", "imagen", "gemini", "google veo", "veo ", "sora", "runway", "pika",
    "kling", "luma", "dream machine", "hailuo", "minimax", "black forest labs", "flux.1", "leonardo.ai", "ideogram", "grok", "aurora", "krea",
    "synthesia", "heygen", "deepfacelab", "faceswap"
  ] as const

  /** Names of editing software as they appear in the fields they write, lower case. */
  static readonly EDITORS = [
    "photoshop", "lightroom", "gimp", "affinity", "pixelmator", "paint.net", "snapseed", "picsart", "after effects", "premiere", "davinci resolve",
    "final cut", "capcut", "imovie", "vegas", "kdenlive", "shotcut", "blender", "nuke", "fusion"
  ] as const

  /** Names of tools that re-encode a video and write their name in it, lower case. */
  static readonly ENCODERS = ["lavf", "ffmpeg", "handbrake", "libx264", "x264", "x265"] as const

  /** The keys whose value names the device that took a picture: EXIF's Make and Model, a phone video's (com.apple.quicktime.make, com.android.model…). */
  private static readonly MAKE_KEYS = /(^|[:.])(make|model|manufacturer|cameramodelname)$/i

  /**
   * Looks for the marks of Content Credentials and of digital source types in a file's bytes: the label "c2pa" of a JUMBF box, the addresses
   * of the IPTC digital source types, and the text after a manifest's "claim_generator" and "softwareAgent".
   */
  static marks(bytes: Uint8Array): EmbeddedMarks {
    // Latin-1 keeps one character per byte, so that positions in the text are positions in the bytes, and binary does not throw.
    const text = new TextDecoder("latin1").decode(bytes)
    const contentCredentials = /jumb[\s\S]{0,64}c2pa/.test(text) || text.includes("c2pa.claim") || text.includes("c2pa.signature")
    const digitalSourceTypes = [...new Set([...text.matchAll(/digitalsourcetype\/([A-Za-z]+)/g)].map(match => match[1]))]
    const agents = new Set<string>()
    for (const match of text.matchAll(/(claim_generator|softwareAgent)[\s\S]{0,24}?([\x20-\x7e]{3,120})/g)) {
      const agent = match[2].replace(/^[^A-Za-z0-9]+/, "").trim()
      if (agent.length >= 3 && !/^(name|version|info)$/i.test(agent)) agents.add(agent)
    }
    return { contentCredentials, digitalSourceTypes, agents: [...agents] }
  }

  /** What `groups` and `marks` say of how the picture was made (see MetadataSignalKind), warnings first. */
  static signals(groups: readonly MetadataGroup[], marks?: EmbeddedMarks): MetadataSignal[] {
    const signals: MetadataSignal[] = []
    const add = (kind: MetadataSignalKind, level: MetadataSignal["level"], detail: string) => {
      if (!signals.some(signal => signal.kind === kind && signal.detail === detail)) signals.push({ kind, level, detail })
    }
    const sources = new Set(marks?.digitalSourceTypes ?? [])
    for (const group of groups) {
      for (const entry of group.entries) {
        for (const match of entry.value.matchAll(/digitalsourcetype\/([A-Za-z]+)/gi)) sources.add(match[1])
        if (/digitalsourcetype/i.test(entry.key) && /^[A-Za-z]+$/.test(entry.value)) sources.add(entry.value)
      }
    }
    for (const source of sources) {
      if ((MediaMetadata.GENERATED_SOURCES as readonly string[]).includes(source)) add("generated", "warning", source)
      else if ((MediaMetadata.COMPOSITE_SOURCES as readonly string[]).includes(source)) add("composite", "warning", source)
      else if ((MediaMetadata.CAPTURE_SOURCES as readonly string[]).includes(source)) add("capture", "info", source)
    }
    // A whole word, so that LumaFusion is not Luma; an encoder's name may run into its version (Lavf60.16.100).
    const named = (value: string, names: readonly string[], versioned = false) => {
      const lower = ` ${value.toLowerCase()} `
      return names.find(name => new RegExp(`(^|[^a-z0-9])${MediaMetadata.escape(name.trim())}(${versioned ? "[^a-z]" : "[^a-z0-9]"}|$)`).test(lower))
    }
    let camera: string[] = []
    for (const group of groups) {
      for (const { key, value } of group.entries) {
        if (MediaMetadata.MAKE_KEYS.test(key) && value.trim()) camera.push(value.trim())
        // A PNG written by an image generator keeps its prompt and settings under "parameters" (AUTOMATIC1111) or "prompt"/"workflow" (ComfyUI).
        if (group.name === "png" && /^(parameters|prompt|workflow)$/i.test(key)) add("generatorNamed", "warning", `${key}: ${MediaMetadata.short(value)}`)
        const generator = named(value, MediaMetadata.GENERATORS)
        if (generator && /software|creator|tool|agent|generator|encoder|producer|comment|description|parameters|history|make|model|title/i.test(key)) {
          add("generatorNamed", "warning", `${key}: ${MediaMetadata.short(value)}`)
          continue
        }
        if (/software|creatortool|history|agent|encoder|producer|encoded/i.test(key)) {
          if (named(value, MediaMetadata.EDITORS)) add("editedWith", "info", `${key}: ${MediaMetadata.short(value)}`)
          else if (named(value, MediaMetadata.ENCODERS, true)) add("reencoded", "info", `${key}: ${MediaMetadata.short(value)}`)
        }
      }
    }
    for (const agent of marks?.agents ?? []) {
      if (named(agent, MediaMetadata.GENERATORS)) add("generatorNamed", "warning", `C2PA: ${MediaMetadata.short(agent)}`)
      else if (named(agent, MediaMetadata.EDITORS)) add("editedWith", "info", `C2PA: ${MediaMetadata.short(agent)}`)
    }
    if (marks?.contentCredentials) add("contentCredentials", "info", marks.agents.map(MediaMetadata.short).join(", "))
    camera = [...new Set(camera)]
    if (camera.length > 0) add("camera", "info", camera.join(" "))
    else add("noCamera", "info", "")
    return [...signals.filter(signal => signal.level === "warning"), ...signals.filter(signal => signal.level === "info")]
  }

  private static short(value: string): string {
    const flat = value.replace(/\s+/g, " ").trim()
    return flat.length > 120 ? `${flat.slice(0, 117)}…` : flat
  }

  private static escape(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  }
}
