import type { ObserverMapImage } from "../engine/model/ObserverMaps.js"
import { PictureFetch, type PictureFailure } from "../engine/reference/PictureFetch.js"
import type { ObserverMapPicture } from "./ObserverMapRenderer.js"

/** One picture's file, once asked for: read, refused, or neither yet. */
interface PictureFile {
  picture?: { source: CanvasImageSource, width: number, height: number }
  failure?: PictureFailure
}

/** The files of the pictures laid over the witness's map (see ObserverMaps.images), read once each. */
export class ObserverMapPictures {
  private readonly files = new Map<string, PictureFile>()

  /** `settled` is told when a file is read or refused. */
  constructor(private readonly settled: () => void, private readonly read: (address: string) => Promise<NonNullable<PictureFile["picture"]>> = ObserverMapPictures.read) {}

  /** Those of `images` that can be drawn now; the others are asked for. */
  drawn(images: readonly ObserverMapImage[], address: (src: string) => string): ObserverMapPicture[] {
    const drawn: ObserverMapPicture[] = []
    for (const image of images) {
      if (!image.src || !(image.widthM > 0)) continue
      const picture = this.file(address(image.src)).picture
      if (picture) drawn.push({ image, source: picture.source, aspect: picture.width / picture.height })
    }
    return drawn
  }

  /** Why the picture at `address` could not be read, once it was asked for. */
  failureOf(address: string): PictureFailure | undefined {
    return this.files.get(address)?.failure
  }

  private file(address: string): PictureFile {
    const known = this.files.get(address)
    if (known) return known
    const file: PictureFile = {}
    this.files.set(address, file)
    void this.read(address).then(picture => { file.picture = picture }, error => { file.failure = PictureFetch.failureOf(error) }).then(this.settled)
    return file
  }

  /** Through an image element, which reads a drawing (SVG) as well as a photograph. */
  private static async read(address: string): Promise<NonNullable<PictureFile["picture"]>> {
    const url = URL.createObjectURL(await PictureFetch.blob(address))
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      // A drawing that states no size has none of its own: a square, which its author's width then sizes.
      return { source: image, width: image.naturalWidth || 1, height: image.naturalHeight || 1 }
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
