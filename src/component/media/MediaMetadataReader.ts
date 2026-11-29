import { MediaMetadata, type MediaMetadataResult, type MetadataEntry, type MetadataGroup } from "../../engine/media/MediaMetadata.js"

/**
 * Reads what a picture's or a video's file says of itself (see MediaMetadata): a picture's EXIF, XMP, IPTC, ICC and PNG text through
 * ExifReader, a video's container, tags and tracks through mediabunny, and in both the marks of Content Credentials and of digital source
 * types in the bytes. Loaded only when a file is looked at, with what it reads through (see MediaMetadataElement).
 */
export class MediaMetadataReader {
  /** How much of a file's bytes is looked through for its marks: all of a file this size, else its beginning and its end, where boxes are. */
  static readonly MARKS_WHOLE_BYTES = 32 * 1024 * 1024
  static readonly MARKS_END_BYTES = 8 * 1024 * 1024
  /** How many of a video's first frames say whether its frame rate holds (a phone's often does not). */
  static readonly INTERVAL_PACKETS = 300

  /** What `src` says of itself: a data: address as a reference keeps a file picked from the disk, or an address it can be read from. */
  static async readSource(src: string): Promise<MediaMetadataResult> {
    const response = await fetch(src)
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
    const blob = await response.blob()
    return MediaMetadataReader.read(blob, decodeURIComponent(src.startsWith("data:") ? "" : new URL(src, location.href).pathname.split("/").pop() ?? ""))
  }

  /** What `blob` says of itself; `name` is its file name, when it has one, which says what it is when its type does not. */
  static async read(blob: Blob, name = (blob as File).name ?? ""): Promise<MediaMetadataResult> {
    const marks = MediaMetadata.marks(await MediaMetadataReader.markBytes(blob))
    const groups = MediaMetadataReader.isVideo(blob, name) ? await MediaMetadataReader.video(blob) : await MediaMetadataReader.picture(blob)
    if (marks.contentCredentials || marks.digitalSourceTypes.length > 0) {
      groups.push({
        name: "provenance",
        entries: [
          { key: "C2PA", value: marks.contentCredentials ? "present (signature not checked)" : "absent" },
          ...marks.digitalSourceTypes.map(type => ({ key: "digitalSourceType", value: type })),
          ...marks.agents.map(agent => ({ key: "agent", value: agent }))
        ]
      })
    }
    return { groups: groups.filter(group => group.entries.length > 0), signals: MediaMetadata.signals(groups, marks) }
  }

  private static isVideo(blob: Blob, name: string): boolean {
    return blob.type.startsWith("video/") || /\.(mp4|m4v|mov|webm|mkv|avi|3gp)$/i.test(name)
  }

  private static async markBytes(blob: Blob): Promise<Uint8Array> {
    if (blob.size <= MediaMetadataReader.MARKS_WHOLE_BYTES) return new Uint8Array(await blob.arrayBuffer())
    const end = MediaMetadataReader.MARKS_END_BYTES
    const head = new Uint8Array(await blob.slice(0, end).arrayBuffer())
    const tail = new Uint8Array(await blob.slice(blob.size - end).arrayBuffer())
    const both = new Uint8Array(head.length + tail.length)
    both.set(head)
    both.set(tail, head.length)
    return both
  }

  /** A picture's fields, by the kind of metadata ExifReader found them in. */
  private static async picture(blob: Blob): Promise<MetadataGroup[]> {
    const ExifReader = await import("exifreader")
    const tags = await ExifReader.load(await blob.arrayBuffer(), { expanded: true, includeUnknown: true }) as unknown as Record<string, Record<string, unknown> | undefined>
    const groups: MetadataGroup[] = []
    for (const [name, group] of Object.entries(tags)) {
      if (!group || typeof group !== "object") continue
      const entries: MetadataEntry[] = []
      for (const [key, tag] of Object.entries(group)) {
        // The thumbnail's own picture, and the raw XMP packet whose fields are listed one by one, are not fields to read.
        if (key === "_raw" || key === "image" || key === "base64") continue
        const value = MediaMetadataReader.text(tag)
        if (value !== undefined) entries.push({ key, value })
      }
      groups.push({ name: name.toLowerCase(), entries })
    }
    return groups
  }

  /** A video's container, tags and tracks, through mediabunny. */
  private static async video(blob: Blob): Promise<MetadataGroup[]> {
    const { ALL_FORMATS, BlobSource, EncodedPacketSink, Input } = await import("mediabunny")
    const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS })
    const groups: MetadataGroup[] = []
    const format = await input.getFormat()
    groups.push({
      name: "container",
      entries: [
        { key: "format", value: format.name },
        { key: "mimeType", value: await input.getMimeType() },
        { key: "durationS", value: (await input.computeDuration()).toFixed(3) },
        { key: "bytes", value: String(blob.size) }
      ]
    })
    const tags = await input.getMetadataTags()
    const tagEntries: MetadataEntry[] = []
    for (const [key, value] of Object.entries(tags)) {
      if (key === "raw" || key === "images") continue
      const text = MediaMetadataReader.text(value)
      if (text !== undefined) tagEntries.push({ key, value: text })
    }
    for (const [key, value] of Object.entries(tags.raw ?? {})) {
      const text = MediaMetadataReader.text(value)
      if (text !== undefined) tagEntries.push({ key, value: text })
    }
    groups.push({ name: "tags", entries: tagEntries })
    for (const [index, track] of (await input.getVideoTracks()).entries()) {
      const stats = await track.computePacketStats(100)
      const entries: MetadataEntry[] = [
        { key: "codec", value: (await track.getCodecParameterString()) ?? String(track.codec) },
        { key: "size", value: `${track.codedWidth}×${track.codedHeight}` },
        { key: "displaySize", value: `${track.displayWidth}×${track.displayHeight}` },
        { key: "rotation", value: `${track.rotation}°` },
        { key: "frameRate", value: stats.averagePacketRate.toFixed(3) },
        { key: "bitrate", value: `${Math.round(stats.averageBitrate / 1000)} kb/s` }
      ]
      // Whether the frames come at a steady rate: the spread of the intervals between the first frames, as their timestamps say.
      const times: number[] = []
      for await (const packet of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true })) {
        times.push(packet.timestamp)
        if (times.length >= MediaMetadataReader.INTERVAL_PACKETS) break
      }
      times.sort((a, b) => a - b)
      const intervals = times.slice(1).map((t, i) => (t - times[i]) * 1000).filter(ms => ms > 0)
      if (intervals.length > 1) entries.push({ key: "frameIntervalMs", value: `${Math.min(...intervals).toFixed(1)}–${Math.max(...intervals).toFixed(1)}` })
      if (track.languageCode && track.languageCode !== "und") entries.push({ key: "language", value: track.languageCode })
      groups.push({ name: `video-track-${index + 1}`, entries })
    }
    for (const [index, track] of (await input.getAudioTracks()).entries()) {
      groups.push({
        name: `audio-track-${index + 1}`,
        entries: [
          { key: "codec", value: (await track.getCodecParameterString()) ?? String(track.codec) },
          { key: "sampleRate", value: `${track.sampleRate} Hz` },
          { key: "channels", value: String(track.numberOfChannels) }
        ]
      })
    }
    return groups
  }

  /** A field's value written out, or undefined for one that holds nothing to read (bytes, an empty value). */
  private static text(tag: unknown): string | undefined {
    if (tag === undefined || tag === null) return undefined
    if (tag instanceof Date) return tag.toISOString()
    if (typeof tag === "string") return tag.trim() || undefined
    if (typeof tag === "number" || typeof tag === "boolean") return String(tag)
    if (tag instanceof Uint8Array || tag instanceof ArrayBuffer) return undefined
    if (typeof tag === "object") {
      const { description, value } = tag as { description?: unknown, value?: unknown }
      if (typeof description === "string" && description.trim()) return description.trim()
      if (value !== undefined && value !== tag) return MediaMetadataReader.text(value)
      try {
        const json = JSON.stringify(tag)
        return json && json !== "{}" ? (json.length > 400 ? `${json.slice(0, 397)}…` : json) : undefined
      } catch {
        return undefined
      }
    }
    return undefined
  }
}
