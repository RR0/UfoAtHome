import { MapTurn } from "./MapTurn.js"
import type { GeoBounds } from "../render3d/terrain/GeoBounds.js"
import type { ImageryTexture } from "../render3d/terrain/ImageryProvider.js"
import { fractionWithinBounds } from "../render3d/terrain/TileMath.js"
import type { ObserverMapImage } from "../engine/model/ObserverMaps.js"
import { geoToLocalMeters, localMetersToGeo } from "../render3d/terrain/GeoProjection.js"
import type { ObserverPath } from "../engine/place/ObserverPath.js"
import { DEFAULT_TRACE_COLOR } from "../engine/model/Trace.js"

/** A line, place or outline an investigator drew (see InvestigatorTrace), with its name already
 * chosen for the reader's language. */
export interface ObserverMapTrace {
  kind: "point" | "line" | "polygon"
  points: ReadonlyArray<{ lat: number; lng: number }>
  color?: string
  label?: string
}

/** A named moment of the account (see Milestone) at the place the observer had reached by then. */
export interface ObserverMapMarker {
  label: string
  lat: number
  lng: number
  /** The instant it names, so a click on it can go there. */
  t: number
  /** The account's own sentence about it, which is what a hovering reader wants — the letter is
   * already drawn. */
  note?: string
  /** The one the playhead is currently in — drawn filled, the others hollow. */
  current: boolean
}

/** Something on the map a pointer can be over: what to call it, and what it is, so a caller can
 * decide what a click on it should do. */
export interface ObserverMapTarget {
  kind: "north" | "observer" | "milestone" | "decor" | "phenomenon" | "witness"
  /** What to show the reader — already in their own language when the recording states one. */
  label: string
  /** Where it stands, so a caller can work out which way to look to see it. */
  lat: number
  lng: number
  /** For a milestone: the instant it names, so a click can go there. */
  t?: number
  /** For a phenomenon: the direction it was seen in, degrees, which a click turns the view to. */
  azimuthDeg?: number
  altitudeDeg?: number
  /** For the observer or another witness: their account (see WitnessAccount.key), when there is one to open. */
  account?: string
}

/** Another witness than the one the map is of, where they were at that instant. */
export interface ObserverMapWitness {
  lat: number
  lng: number
  headingDeg?: number
  label: string
  /** What their mark says: their initials. */
  initials: string
  account?: string
}

/** The way something in the sky was from the witness (see PhenomenonBearings). */
export interface ObserverMapBearing {
  azimuthDeg: number
  altitudeDeg: number
  /** Half of the azimuth it took up, degrees. */
  halfWidthDeg: number
  label: string
}

/** A bearing as it is drawn, for a pointer to be found in: angles in the canvas's own sense, radians. */
interface ObserverMapSector {
  target: ObserverMapTarget
  x: number
  y: number
  middle: number
  half: number
  reach: number
}

/** Something seen whose place is known (see BodyPlaces), marked there instead of by the sector it was seen in. */
export interface ObserverMapPhenomenon {
  lat: number
  lng: number
  /** The direction it was seen in, degrees, when it can be told. */
  azimuthDeg?: number
  altitudeDeg?: number
  label: string
}

/** One piece of scenery the recording places on the ground — see DecorObject, whose eastM/northM
 * are resolved against the observer's own t=0 position before they get here. */
export interface ObserverMapDecor {
  lat: number
  lng: number
  /** What the recording calls it, when it says — see DecorObject.title. */
  label?: string
  /** Which way it faces, when the recording says — a parked car and a shack are different facts. */
  headingDeg?: number
  /** Part of the setting rather than of the account (see DecorInterest): drawn faintly, under the rest. */
  setting?: boolean
}

/** A picture laid over the ground (see ObserverMapImage), its file read. */
export interface ObserverMapPicture {
  image: ObserverMapImage
  source: CanvasImageSource
  /** Its width over its height. */
  aspect: number
}

/** Where a picture stands on the map, in the page's pixels: its centre, its size, and how far it is turned, in radians. */
interface PicturePlace {
  x: number
  y: number
  width: number
  height: number
  angle: number
}

/** Everything the map shows at one instant of the recording. Assembled by the component, so this
 * renderer never reaches into a Sighting and can be exercised on any canvas. */
export interface ObserverMapFrame {
  /** The ground the canvas covers, north up. */
  bounds: GeoBounds
  /** The photograph under it, with its OWN bounds — normally larger than `bounds`, and placed by
   * them rather than stretched to fit (see ImageryTexture.bounds). Absent when the tiles could not
   * be fetched, which the map survives: the path is the point, the photograph is the context. */
  imagery?: ImageryTexture
  /** The ground around that photograph, drawn under it (see MapSurroundings). */
  surroundings?: ImageryTexture
  /** The pictures the recording lays over it, the first under the others. */
  pictures?: ReadonlyArray<ObserverMapPicture>
  /** The id of the one being placed by hand, outlined with the corner it is sized and turned by. */
  placedPicture?: string
  path: ObserverPath
  /** Where the observer is at the playhead — absent only for a recording whose track has coordinates
   * at some times and not at this one. */
  position?: { lat: number; lng: number }
  /**
   * Which way the VIEW is pointing, degrees clockwise from true north — the observer's own heading,
   * plus however far a reader has since turned to look at something (see SceneElement.lookToward).
   *
   * The view rather than the record, because the map's job is to explain the picture beside it: a
   * cone still aimed where the observer looked while the picture shows somewhere else would have the
   * two disagree, and the reader has no way to tell which is lying. They coincide until somebody
   * turns the view, which is most of the time.
   *
   * Undefined means the recording never said, and then NO cone is drawn — a cone pointing north at
   * a observer who was never asked which way they looked would be the map inventing the one thing it
   * is being consulted about.
   */
  headingDeg?: number
  /** The azimuth that is up, degrees; north when absent. */
  upDeg?: number
  /** What the north mark is called, when pressing it does something: it is then a target. */
  northLabel?: string
  /** Half of what the instrument takes in across, degrees of azimuth — see
   * ImageProjection.halfWidthAngleDeg. */
  coneHalfAngleDeg?: number
  /** Which way each phenomenon whose place is not known was seen at the playhead. */
  bearings?: ReadonlyArray<ObserverMapBearing>
  /** Those whose place is known, there. */
  phenomena?: ReadonlyArray<ObserverMapPhenomenon>
  markers: ReadonlyArray<ObserverMapMarker>
  /** What an investigator drew over this ground, drawn as theirs — see paintTraces. */
  traces?: ReadonlyArray<ObserverMapTrace>
  /** The scenery the recording puts on this ground — the shack, the patrol car, the other
   * observers. Drawn because a cone that clears a landmark is only evidence once the landmark is on
   * the map too. */
  decor: ReadonlyArray<ObserverMapDecor>
  /**
   * How dark it was, 0 in daylight to 1 well after dusk — see the night wash below.
   *
   * The imagery is somebody's daytime photograph of that ground, always, whatever hour the account
   * is about. Laying it unchanged under a 02:45 sighting says the observers could see a sunlit
   * countryside, which they could not. Absent means nothing has been worked out about the light,
   * and then the photograph is left as it came.
   */
  nightFraction?: number
  /** The other witnesses, marked by their initials, apart from the scenery: they are who the account can be checked with. */
  witnesses?: ReadonlyArray<ObserverMapWitness>
  /** The observer's own account (see ObserverMapTarget.account). */
  observerAccount?: string
  /** Who was standing there — what a reader hovering the dot is asking. */
  observerLabel?: string
  /** What the imagery provider's own licence requires be shown wherever its tiles are (see
   * ImageryProvider.attribution) — or, when there are no tiles, what says so. Drawn on the map
   * itself rather than in a strip beneath it: a caption laid over the canvas from outside covers
   * whatever the map had put there, and what it covered here was the scale. */
  attribution?: string
}

/**
 * The observer's own position and gaze, drawn from above on real aerial imagery, in step with the
 * frame being played.
 *
 * The reconstruction answers "what did they see"; this answers the question underneath it — "from
 * where, and looking at what". Those are different pieces of evidence and the second is the one a
 * reader can check against a road, a canyon rim, a hangar or a runway, none of which the view from
 * inside the observer's eyes can show.
 *
 * The CONE is why this is worth building rather than a pin on a map. It is the instrument's real
 * horizontal field (see ObserverMapFrame.coneHalfAngleDeg) laid over the ground, so a account
 * placing something over a landmark that falls outside it is a account with a problem — and one
 * placing it squarely inside is one more thing that holds together. A map that drew a fixed
 * decorative wedge would answer neither way.
 *
 * NORTH IS UP, always, and the cone turns within it. The alternative — turning the map with the
 * observer — costs the reader the one frame of reference they can carry between this and every other
 * map of the site they will ever look at.
 */
export class ObserverMapRenderer {
  /** Metres the scale bar may be, coarsest first — the bar takes the largest that still fits in
   * about a third of the map, so it lands on a number a reader can multiply in their head. */
  private static readonly SCALE_STEPS_M = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5]
  /**
   * Radius of a named moment's own disc, pixels — and the distance within which the observer is
   * standing ON one rather than near it.
   *
   * Sized for the panel it lives in, which is a fraction of a player that is itself often a column
   * in an article: a mark that would be discreet on a full-screen map is a speck here, and the
   * letter inside it has to be readable at a glance or the moments may as well not be on the map.
   */
  private static readonly MARKER_RADIUS_PX = 8.5
  /**
   * How close the observer has to be to a named moment's own point to count as STANDING ON it —
   * METRES, not pixels, so the answer does not change with the zoom a recording happens to get.
   *
   * About a person's own footprint. The ring says "he is at this moment", and testing it against
   * the marker's drawn radius kept it up for as long as the dot was still inside the disc — a
   * second or two of him plainly walking away, and through the whole of a run at Socorro, where
   * fifteen metres is barely two pixels. Leaving a moment should look like leaving it, at once.
   */
  private static readonly ON_MARKER_M = 3

  /**
   * What was drawn where, last time this painted — the map's own hit test.
   *
   * Recorded as it paints rather than recomputed on hover: the two would then be two answers to
   * the same question, and a reader pointing at a mark and being told about a different one is the
   * kind of bug nobody reports because it looks like their own aim.
   */
  private targets: Array<ObserverMapTarget & { x: number; y: number; radius: number }> = []
  private sectors: ObserverMapSector[] = []

  /**
   * How many of the canvas's own pixels make one pixel of the page. Everything here is measured in the page's: a letter drawn nine
   * canvas pixels high is four and a half on a screen of double density, and nobody reads that.
   */
  pixelRatio = 1

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  /**
   * What the pointer is over, in the canvas's own pixels — nearest first, so the observer wins over
   * a moment they are standing on, which is what somebody pointing at the dot means.
   */
  hitTest(canvasX: number, canvasY: number): ObserverMapTarget | undefined {
    const x = canvasX / this.pixelRatio
    const y = canvasY / this.pixelRatio
    let best: (ObserverMapTarget & { x: number; y: number; radius: number }) | undefined
    let bestDistance = Infinity
    for (const target of this.targets) {
      const distance = Math.hypot(target.x - x, target.y - y)
      // Ties go to whatever was drawn last, which is the order things are painted in: the observer
      // over a moment they are standing on, a moment over the scenery beneath it. Somebody pointing
      // at a stack of marks means the one on top — it is the one they can see.
      if (distance > target.radius || distance > bestDistance) continue
      best = target
      bestDistance = distance
    }
    // A sector covers ground that marks stand on: it is what is meant where there is none.
    return best ?? this.sectorAt(x, y)
  }

  private get width(): number {
    return this.ctx.canvas.width / this.pixelRatio
  }

  private get height(): number {
    return this.ctx.canvas.height / this.pixelRatio
  }

  paint(frame: ObserverMapFrame): void {
    const { ctx } = this
    ctx.save()
    if (this.pixelRatio !== 1) ctx.scale(this.pixelRatio, this.pixelRatio)
    this.targets = []
    this.sectors = []
    const aspect = this.width / this.height
    if (!frame.upDeg) this.turn = MapTurn.NORTH_UP
    else if (frame.upDeg !== this.turn.upDeg || aspect !== this.turn.aspect) this.turn = new MapTurn(frame.upDeg, aspect)
    ctx.clearRect(0, 0, this.width, this.height)
    this.paintGround(frame)
    this.paintPictures(frame)
    this.paintNight(frame.nightFraction)
    this.paintPath(frame)
    this.paintTraces(frame)
    if (frame.position) {
      this.paintCone(frame, frame.position)
      this.paintBearings(frame, frame.position)
      // OVER the cone, not under it. Scenery is what the cone is checked against — "was the shack
      // inside what they could see" — and a landmark tinted by the very wedge it is being compared
      // with is a landmark nobody can read: cyan under that yellow wash comes out green, which is
      // how this was drawn and invisible at first.
      this.paintDecor(frame)
      this.paintPhenomena(frame)
      this.paintMarkers(frame)
      this.paintWitnesses(frame)
      this.paintObserver(frame, frame.position)
    } else {
      this.paintDecor(frame)
      this.paintPhenomena(frame)
      this.paintMarkers(frame)
      this.paintWitnesses(frame)
    }
    this.paintPictureOutline(frame)
    this.paintNorth(frame)
    this.paintFooter(frame.bounds, frame.attribution)
    ctx.restore()
  }

  /** Where a real coordinate falls on this canvas. The one conversion the whole map is built on —
   * every mark below goes through it, so nothing can drift out of register with anything else. */
  private toCanvas(bounds: GeoBounds, lat: number, lng: number): { x: number; y: number } {
    const fraction = fractionWithinBounds(bounds, lng, lat)
    const shown = this.turn.shown(fraction.x, fraction.y)
    return { x: shown.x * this.width, y: shown.y * this.height }
  }

  /** How the map last painted was turned: the marks turn with it, and what is written on them does not. */
  private turn = MapTurn.NORTH_UP

  /** An azimuth as an angle of the canvas, radians: clockwise from its right, its y growing downward. */
  private angleOf(azimuthDeg: number): number {
    return (azimuthDeg - this.turn.upDeg - 90) * Math.PI / 180
  }

  /** The photograph, placed by its own extent — and a plain dark field when there is none, which is
   * what an embed with no network, a blocked tile host, or a test gets. Drawn either way rather
   * than left blank: everything above needs something to be legible against. */
  private paintGround(frame: ObserverMapFrame): void {
    const { ctx } = this
    ctx.fillStyle = "#1d2321"
    ctx.fillRect(0, 0, this.width, this.height)
    const grounds = [frame.surroundings, frame.imagery].filter(imagery => imagery !== undefined)
    if (grounds.length === 0) return
    const draw = () => {
      for (const imagery of grounds) {
        const from = fractionWithinBounds(frame.bounds, imagery.bounds.west, imagery.bounds.north)
        const to = fractionWithinBounds(frame.bounds, imagery.bounds.east, imagery.bounds.south)
        ctx.drawImage(imagery.source, from.x * this.width, from.y * this.height, (to.x - from.x) * this.width, (to.y - from.y) * this.height)
      }
    }
    if (this.turn.upDeg === 0) return draw()
    ctx.save()
    ctx.translate(this.width / 2, this.height / 2)
    ctx.rotate(-this.turn.upDeg * Math.PI / 180)
    ctx.translate(-this.width / 2, -this.height / 2)
    draw()
    ctx.restore()
  }

  /** Radius of the corner a picture is sized and turned by, and how near a press has to be. */
  private static readonly HANDLE_PX = 6
  private static readonly HANDLE_REACH_PX = 14

  /** The pictures as last painted, for a pointer to be told which it is over. */
  private pictures: Array<{ picture: ObserverMapPicture, place: PicturePlace }> = []

  private placeOf(bounds: GeoBounds, { image, aspect }: ObserverMapPicture): PicturePlace {
    const centre = this.toCanvas(bounds, image.lat, image.lng)
    const east = localMetersToGeo(image.widthM, 0, image.lat, image.lng)
    const side = this.toCanvas(bounds, east.lat, east.lng)
    const width = Math.hypot(side.x - centre.x, side.y - centre.y)
    return { x: centre.x, y: centre.y, width, height: width / aspect, angle: (((image.headingDeg ?? 0) - this.turn.upDeg) * Math.PI) / 180 }
  }

  /** Over the ground and, as it is, under the wash of the night and all that the recording states. */
  private paintPictures(frame: ObserverMapFrame): void {
    this.pictures = (frame.pictures ?? []).map(picture => ({ picture, place: this.placeOf(frame.bounds, picture) }))
    const { ctx } = this
    for (const { picture, place } of this.pictures) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, Math.max(0, picture.image.opacity ?? 1))
      ctx.translate(place.x, place.y)
      ctx.rotate(place.angle)
      ctx.drawImage(picture.source, -place.width / 2, -place.height / 2, place.width, place.height)
      ctx.restore()
    }
  }

  private paintPictureOutline(frame: ObserverMapFrame): void {
    const placed = this.pictures.find(({ picture }) => picture.image.id === frame.placedPicture)
    if (!placed) return
    const { ctx } = this
    const { x, y, width, height, angle } = placed.place
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    for (const [style, line] of [["rgba(0, 0, 0, 0.7)", 3], ["#ffd34d", 1.5]] as const) {
      ctx.beginPath()
      ctx.rect(-width / 2, -height / 2, width, height)
      ctx.strokeStyle = style
      ctx.lineWidth = line
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(width / 2, -height / 2, ObserverMapRenderer.HANDLE_PX, 0, Math.PI * 2)
    ctx.fillStyle = "#ffd34d"
    ctx.fill()
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)"
    ctx.stroke()
    ctx.restore()
  }

  /** The topmost picture under a point of the canvas, in its own pixels. */
  pictureAt(canvasX: number, canvasY: number): ObserverMapImage | undefined {
    const x = canvasX / this.pixelRatio
    const y = canvasY / this.pixelRatio
    return [...this.pictures].reverse().find(({ place }) => {
      const across = (x - place.x) * Math.cos(place.angle) + (y - place.y) * Math.sin(place.angle)
      const down = (y - place.y) * Math.cos(place.angle) - (x - place.x) * Math.sin(place.angle)
      return Math.abs(across) <= place.width / 2 && Math.abs(down) <= place.height / 2
    })?.picture.image
  }

  /** Whether a point of the canvas is on the corner the picture `id` is sized and turned by. */
  onPictureCorner(id: string, canvasX: number, canvasY: number): boolean {
    const place = this.pictures.find(({ picture }) => picture.image.id === id)?.place
    if (!place) return false
    const cos = Math.cos(place.angle)
    const sin = Math.sin(place.angle)
    const cornerX = place.x + (place.width * cos + place.height * sin) / 2
    const cornerY = place.y + (place.width * sin - place.height * cos) / 2
    return Math.hypot(canvasX / this.pixelRatio - cornerX, canvasY / this.pixelRatio - cornerY) <= ObserverMapRenderer.HANDLE_REACH_PX
  }

  /**
   * A wash over the photograph for the hour the account is about.
   *
   * Over the imagery and UNDER everything the recording itself puts on the map: the path, the cone
   * and the moments are statements, not things a observer had to see by the available light, and
   * dimming them would make a night sighting harder to read for no gain. What darkens is only the
   * borrowed daytime photograph.
   *
   * Blue rather than grey because that is what little colour survives at night — the eye's own rods
   * carry no colour at all, and everything painted for a dark scene in this project already leans
   * this way.
   */
  private paintNight(nightFraction = 0): void {
    if (nightFraction <= 0) return
    const { ctx } = this
    ctx.save()
    ctx.fillStyle = `rgba(6, 12, 30, ${Math.min(nightFraction, 1) * 0.78})`
    ctx.fillRect(0, 0, this.width, this.height)
    ctx.restore()
  }

  /**
   * The scenery, where the recording put it.
   *
   * Small and plain on purpose. These are the things the cone is checked AGAINST — did the shack
   * fall inside what they could see, was the patrol car between them and it — so they have to be
   * findable without competing with the path or the moments for attention.
   *
   * What only makes up the setting (see ObserverMapDecor.setting) comes first and faint: a wood is a haze of dots over the photograph,
   * which still says where the trees are, and the one car in it is what stands out.
   */
  private paintDecor(frame: ObserverMapFrame): void {
    const { ctx } = this
    this.paintSetting(frame)
    for (const object of frame.decor) {
      if (object.setting) continue
      const at = this.toCanvas(frame.bounds, object.lat, object.lng)
      if (object.label) {
        this.targets.push({ kind: "decor", label: object.label, lat: object.lat, lng: object.lng, x: at.x, y: at.y, radius: 7 })
      }
      ctx.beginPath()
      ctx.rect(at.x - 3.5, at.y - 3.5, 7, 7)
      ctx.fillStyle = "rgba(120, 220, 255, 0.85)"
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = "rgba(0, 0, 0, 0.7)"
      ctx.stroke()
      if (object.headingDeg === undefined) continue
      // A short tick the way it faces — a parked car and a shack are different facts, and which way
      // a vehicle was pointed is one of them.
      const angle = this.angleOf(object.headingDeg)
      ctx.beginPath()
      ctx.moveTo(at.x, at.y)
      ctx.lineTo(at.x + Math.cos(angle) * 10, at.y + Math.sin(angle) * 10)
      ctx.lineWidth = 3
      ctx.strokeStyle = "rgba(0, 0, 0, 0.6)"
      ctx.stroke()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = "rgba(120, 220, 255, 0.9)"
      ctx.stroke()
    }
  }

  /** Radius of a dot of the setting, pixels, and how near a pointer has to be to be told what it is. */
  private static readonly SETTING_RADIUS_PX = 1.75
  private static readonly SETTING_REACH_PX = 3.5

  /** One path for them all: there may be hundreds, and where they crowd they must not add up to a solid patch. */
  private paintSetting(frame: ObserverMapFrame): void {
    const { ctx } = this
    const radius = ObserverMapRenderer.SETTING_RADIUS_PX
    ctx.beginPath()
    for (const object of frame.decor) {
      if (!object.setting) continue
      const at = this.toCanvas(frame.bounds, object.lat, object.lng)
      if (object.label) {
        this.targets.push({ kind: "decor", label: object.label, lat: object.lat, lng: object.lng, x: at.x, y: at.y, radius: ObserverMapRenderer.SETTING_REACH_PX })
      }
      ctx.moveTo(at.x + radius, at.y)
      ctx.arc(at.x, at.y, radius, 0, Math.PI * 2)
    }
    ctx.fillStyle = "rgba(120, 220, 255, 0.35)"
    ctx.fill()
  }

  /** The whole journey at once, drawn under everything else and in full from the first frame: this
   * is the recording's own statement about where the observer went, not a trail growing behind them,
   * and a reader asking "where does this road go" should not have to play to the end to find out. */
  private paintPath(frame: ObserverMapFrame): void {
    if (!frame.path.moved) return
    const { ctx } = this
    const points = frame.path.points.map(point => this.toCanvas(frame.bounds, point.lat, point.lng))
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
    // Twice, dark under light: a white line alone vanishes over pale ground (a desert road, a roof,
    // snow) and a dark one vanishes over everything else. Nothing can be assumed about the colour
    // of a photograph nobody has looked at yet.
    ctx.lineJoin = "round"
    ctx.lineCap = "round"
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)"
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)"
    ctx.lineWidth = 2
    ctx.stroke()
  }

  /**
   * What an investigator drew: lines of sight, axes, outlines, markers.
   *
   * In the colour they chose, or one nothing else on this map is, and dashed, so that a reader never
   * takes somebody's line for the observer's own path (white, solid) or for the instrument's cone.
   * Under the observer and the markers: it is a claim to be compared with where the observer stood,
   * not a thing to hide them.
   */
  private paintTraces(frame: ObserverMapFrame): void {
    const { ctx } = this
    for (const trace of frame.traces ?? []) {
      const points = trace.points.map(point => this.toCanvas(frame.bounds, point.lat, point.lng))
      if (points.length === 0) continue
      const color = trace.color ?? DEFAULT_TRACE_COLOR
      if (trace.kind === "point") {
        ctx.beginPath()
        ctx.moveTo(points[0].x, points[0].y - 6)
        ctx.lineTo(points[0].x + 6, points[0].y)
        ctx.lineTo(points[0].x, points[0].y + 6)
        ctx.lineTo(points[0].x - 6, points[0].y)
        ctx.closePath()
        ctx.fillStyle = color
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = "rgba(0, 0, 0, 0.8)"
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.moveTo(points[0].x, points[0].y)
        for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
        if (trace.kind === "polygon") ctx.closePath()
        ctx.lineJoin = "round"
        ctx.setLineDash([])
        ctx.strokeStyle = "rgba(0, 0, 0, 0.65)"
        ctx.lineWidth = 4.5
        ctx.stroke()
        ctx.setLineDash([9, 5])
        ctx.strokeStyle = color
        ctx.lineWidth = 2.5
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (trace.label) {
        ctx.font = "11px sans-serif"
        ctx.textAlign = "left"
        ctx.textBaseline = "middle"
        // At a line's far end from the observer, where it says what it points at — the same rule as
        // the scene's (see TraceSystem.labelAnchor).
        let at = points[0]
        if (trace.kind === "line" && frame.position) {
          const here = this.toCanvas(frame.bounds, frame.position.lat, frame.position.lng)
          at = points.reduce((far, point) => Math.hypot(point.x - here.x, point.y - here.y) > Math.hypot(far.x - here.x, far.y - here.y) ? point : far)
        }
        this.paintOutlinedText(trace.label, at.x + 9, at.y - 9)
      }
    }
  }

  /**
   * The wedge of ground the instrument had in front of it.
   *
   * FADED OUT WITH DISTANCE AND STOPPED NOWHERE. It has no range and must not appear to claim one:
   * this project stores angles, never distances (see the note on ObserverPose and the angular-only
   * account it keeps), so how far away the phenomenon was is exactly what is unknown. A wedge
   * ending in a clean arc would draw a boundary the record does not contain; one that dissolves
   * says "somewhere along here" — which is the truth.
   *
   * Drawn at the horizon, ignoring how far up or down they were looking. A observer craning their
   * neck sweeps a wider piece of ground than this, and one looking at their feet sweeps a narrower
   * one; both are refinements on an azimuth this already gets right.
   */
  private paintCone(frame: ObserverMapFrame, position: { lat: number; lng: number }): void {
    const { headingDeg, coneHalfAngleDeg } = frame
    if (headingDeg === undefined || coneHalfAngleDeg === undefined) return
    const { ctx } = this
    const origin = this.toCanvas(frame.bounds, position.lat, position.lng)
    // Past the far corner, so the cone always runs off the map rather than stopping inside it.
    const reach = Math.hypot(this.width, this.height)
    // Canvas y grows southward and a heading is measured clockwise from north, which together make
    // the screen angle (heading - 90) in ordinary canvas terms.
    const axis = this.angleOf(headingDeg)
    const half = (coneHalfAngleDeg * Math.PI) / 180
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.arc(origin.x, origin.y, reach, axis - half, axis + half)
    ctx.closePath()
    const fade = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, reach)
    fade.addColorStop(0, "rgba(255, 224, 130, 0.55)")
    fade.addColorStop(0.35, "rgba(255, 224, 130, 0.22)")
    fade.addColorStop(1, "rgba(255, 224, 130, 0)")
    ctx.fillStyle = fade
    ctx.fill()
    ctx.restore()
  }

  private static readonly BEARING_COLOR = "255, 120, 220"
  /** How near the middle of a narrow sector a pointer has to be, pixels. */
  private static readonly BEARING_REACH_PX = 5

  /**
   * Where to look for the phenomenon: the sector it took up as the witness saw it, from one side of it to the other.
   *
   * It dissolves with distance and ends nowhere, for the cone's own reason (see paintCone): a point on the ground, or a sector that stopped,
   * would say how far away it was, and nobody said that. What was too narrow to have two sides here is where they meet, a line.
   */
  private paintBearings(frame: ObserverMapFrame, position: { lat: number; lng: number }): void {
    if (!frame.bearings?.length) return
    const { ctx } = this
    const origin = this.toCanvas(frame.bounds, position.lat, position.lng)
    const reach = Math.max(this.width, this.height) * 0.75
    const fading = (color: string, alpha: number) => {
      const fade = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, reach)
      fade.addColorStop(0, `rgba(${color}, ${alpha})`)
      fade.addColorStop(0.4, `rgba(${color}, ${alpha * 0.7})`)
      fade.addColorStop(1, `rgba(${color}, 0)`)
      return fade
    }
    ctx.beginPath()
    for (const { azimuthDeg, altitudeDeg, halfWidthDeg, label } of frame.bearings) {
      const middle = this.angleOf(azimuthDeg)
      const half = (halfWidthDeg * Math.PI) / 180
      ctx.moveTo(origin.x, origin.y)
      ctx.arc(origin.x, origin.y, reach, middle - half, middle + half)
      ctx.closePath()
      this.sectors.push({ target: { kind: "phenomenon", label, ...position, altitudeDeg, azimuthDeg }, ...origin, middle, half, reach: reach * 0.8 })
    }
    ctx.fillStyle = fading(ObserverMapRenderer.BEARING_COLOR, 0.45)
    ctx.fill()
    // Its sides twice, dark under light, as the path is and for its reason.
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = 4
    ctx.strokeStyle = fading("0, 0, 0", 0.5)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.strokeStyle = fading(ObserverMapRenderer.BEARING_COLOR, 1)
    ctx.stroke()
  }

  /** The sector a point is in, the narrowest of several, clear of the witness's own mark and no further than it can be seen. */
  private sectorAt(x: number, y: number): ObserverMapTarget | undefined {
    let best: ObserverMapSector | undefined
    for (const sector of this.sectors) {
      const away = Math.hypot(x - sector.x, y - sector.y)
      if (away < ObserverMapRenderer.MARKER_RADIUS_PX * 2 || away > sector.reach) continue
      const turn = Math.atan2(y - sector.y, x - sector.x) - sector.middle
      const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))
      if (off <= Math.max(sector.half, ObserverMapRenderer.BEARING_REACH_PX / away) && !(best && best.half <= sector.half)) best = sector
    }
    return best?.target
  }

  private static readonly PHENOMENON_RADIUS_PX = 5

  /** What was seen, where it was: a diamond, which is neither the scenery's square nor a moment's circle, in the colour of the sector. */
  private paintPhenomena(frame: ObserverMapFrame): void {
    if (!frame.phenomena?.length) return
    const { ctx } = this
    const radius = ObserverMapRenderer.PHENOMENON_RADIUS_PX
    ctx.beginPath()
    for (const { lat, lng, azimuthDeg, altitudeDeg, label } of frame.phenomena) {
      const { x, y } = this.toCanvas(frame.bounds, lat, lng)
      this.targets.push({ kind: "phenomenon", label, lat, lng, azimuthDeg, altitudeDeg, x, y, radius: radius + 3 })
      ctx.moveTo(x, y - radius)
      ctx.lineTo(x + radius, y)
      ctx.lineTo(x, y + radius)
      ctx.lineTo(x - radius, y)
      ctx.closePath()
    }
    ctx.fillStyle = `rgb(${ObserverMapRenderer.BEARING_COLOR})`
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "rgba(0, 0, 0, 0.8)"
    ctx.stroke()
  }

  /** One transparent layer, rebuilt when the view, text or active moment changes.
   * Keep the hit targets in the very order in which the markers were drawn. */
  private markerLayer?: {
    ctx: CanvasRenderingContext2D
    pixelRatio: number
    upDeg: number
    bounds: GeoBounds
    markers: ObserverMapMarker[]
    targets: Array<ObserverMapTarget & { x: number; y: number; radius: number }>
  }

  private paintMarkers(frame: ObserverMapFrame): void {
    const { bounds, markers } = frame
    if (!markers.length) return
    const saved = this.markerLayer
    const { width: pixelsWide, height: pixelsHigh } = this.ctx.canvas
    const same = saved && saved.ctx.canvas.width === pixelsWide && saved.ctx.canvas.height === pixelsHigh && saved.pixelRatio === this.pixelRatio && saved.upDeg === this.turn.upDeg
      && saved.bounds.north === bounds.north && saved.bounds.south === bounds.south
      && saved.bounds.east === bounds.east && saved.bounds.west === bounds.west
      && saved.markers.length === markers.length && markers.every((m, i) => {
        const old = saved.markers[i]
        return m.lat === old.lat && m.lng === old.lng && m.current === old.current &&
          m.label === old.label && m.note === old.note && m.t === old.t
      })
    if (same) {
      for (const target of saved.targets) this.targets.push(target)
      this.ctx.drawImage(saved.ctx.canvas, 0, 0, this.width, this.height)
      return
    }
    const ctx = saved?.ctx ?? this.ctx.canvas.ownerDocument?.createElement("canvas").getContext("2d")
    if (!ctx) return this.drawMarkers(frame, this.ctx)
    if (ctx.canvas.width !== pixelsWide) ctx.canvas.width = pixelsWide
    if (ctx.canvas.height !== pixelsHigh) ctx.canvas.height = pixelsHigh
    ctx.clearRect(0, 0, pixelsWide, pixelsHigh)
    const start = this.targets.length
    ctx.save()
    if (this.pixelRatio !== 1) ctx.scale(this.pixelRatio, this.pixelRatio)
    this.drawMarkers(frame, ctx)
    ctx.restore()
    this.markerLayer = { ctx, pixelRatio: this.pixelRatio, upDeg: this.turn.upDeg, bounds: { ...bounds }, markers: markers.map(m => ({ ...m })), targets: this.targets.slice(start) }
    this.ctx.drawImage(ctx.canvas, 0, 0, this.width, this.height)
  }

  /** The named moments, each at the place the observer had reached by then — which is what turns the
   * seek bar's own marks into geography: "C" is not a time here, it is the point where he left the
   * road. */
  private drawMarkers(frame: ObserverMapFrame, ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "bold 10px sans-serif"
    // The one the recording is currently in goes on top, and the rest keep their own order. Two
    // named moments at the same place is not a drawing fault to be nudged apart — a observer who
    // stopped where they stood really did have several things happen at one spot, and moving a
    // marker off its coordinates to make room would be the map lying about where. What can be
    // fixed without lying is which of them is legible, and that is the one being played.
    for (const marker of [...frame.markers].sort((a, b) => Number(a.current) - Number(b.current))) {
      const at = this.toCanvas(frame.bounds, marker.lat, marker.lng)
      this.targets.push({
        kind: "milestone",
        label: marker.note ? `${marker.label} — ${marker.note}` : marker.label,
        lat: marker.lat,
        lng: marker.lng,
        t: marker.t,
        x: at.x,
        y: at.y,
        radius: ObserverMapRenderer.MARKER_RADIUS_PX
      })
      ctx.beginPath()
      ctx.arc(at.x, at.y, ObserverMapRenderer.MARKER_RADIUS_PX, 0, Math.PI * 2)
      ctx.fillStyle = marker.current ? "rgba(255, 224, 130, 0.95)" : "rgba(0, 0, 0, 0.55)"
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)"
      ctx.stroke()
      ctx.fillStyle = marker.current ? "#1d2321" : "#fff"
      ctx.fillText(marker.label, at.x, at.y)
    }
  }

  private static readonly WITNESS_COLOR = "#8fe388"
  private static readonly WITNESS_HEIGHT_PX = 15
  /** How near two marks may be before one is set aside, and how far aside it goes, pixels. */
  private static readonly WITNESS_APART_PX = 18
  private static readonly WITNESS_ASIDE_PX = 24
  /** The ways a mark is set aside, degrees on the canvas, the first free one taken: always the same, so that it does not hop about as they move. */
  private static readonly WITNESS_WAYS_DEG = [-145, -35, 35, 145, -90, 90, 180, 0]
  /** How far inside the edge the mark of somebody off the map is kept. */
  private static readonly WITNESS_EDGE_PX = 15

  /**
   * The other witnesses, each by their initials.
   *
   * Three people in one car are one point of a map: a mark that would cover another, or the observer, is set aside and tied by a line to
   * where they really are, which is then the only place the map states. Who is beyond its edge is marked on it, with an arrow outwards.
   */
  private paintWitnesses(frame: ObserverMapFrame): void {
    if (!frame.witnesses?.length) return
    const { ctx } = this
    const taken = frame.position ? [this.toCanvas(frame.bounds, frame.position.lat, frame.position.lng)] : []
    const free = (x: number, y: number) => taken.every(other => Math.hypot(other.x - x, other.y - y) >= ObserverMapRenderer.WITNESS_APART_PX)
    const edge = ObserverMapRenderer.WITNESS_EDGE_PX
    const inside = (x: number, y: number) => x >= edge && x <= this.width - edge && y >= edge && y <= this.height - edge
    ctx.save()
    ctx.font = "bold 10px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.lineCap = "round"
    for (const { lat, lng, headingDeg, label, initials, account } of frame.witnesses) {
      const at = this.toCanvas(frame.bounds, lat, lng)
      const off = at.x < 0 || at.x > this.width || at.y < 0 || at.y > this.height
      let x = Math.min(this.width - edge, Math.max(edge, at.x))
      let y = Math.min(this.height - edge, Math.max(edge, at.y))
      if (!free(x, y)) {
        const places = [1, 2].flatMap(far => ObserverMapRenderer.WITNESS_WAYS_DEG.map(way => ({
          x: x + Math.cos(way * Math.PI / 180) * ObserverMapRenderer.WITNESS_ASIDE_PX * far,
          y: y + Math.sin(way * Math.PI / 180) * ObserverMapRenderer.WITNESS_ASIDE_PX * far
        })))
        const place = places.find(place => inside(place.x, place.y) && free(place.x, place.y)) ?? places[0]
        if (!off) {
          for (const [color, width] of [["rgba(0, 0, 0, 0.65)", 3.5], [ObserverMapRenderer.WITNESS_COLOR, 1.5]] as const) {
            ctx.beginPath()
            ctx.moveTo(at.x, at.y)
            ctx.lineTo(place.x, place.y)
            ctx.strokeStyle = color
            ctx.lineWidth = width
            ctx.stroke()
          }
        }
        x = place.x
        y = place.y
      }
      taken.push({ x, y })
      const half = Math.max(ObserverMapRenderer.WITNESS_HEIGHT_PX, ctx.measureText(initials).width + 8) / 2
      // Outwards for who is off the map, else the way they look, as the scenery says the way it faces.
      const way = off ? Math.atan2(at.y - y, at.x - x) : headingDeg === undefined ? undefined : this.angleOf(headingDeg)
      if (way !== undefined) this.paintPointer(x, y, way, half)
      ctx.beginPath()
      ctx.roundRect(x - half, y - ObserverMapRenderer.WITNESS_HEIGHT_PX / 2, half * 2, ObserverMapRenderer.WITNESS_HEIGHT_PX, 5)
      ctx.fillStyle = ObserverMapRenderer.WITNESS_COLOR
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = "rgba(0, 0, 0, 0.8)"
      ctx.stroke()
      ctx.fillStyle = "#10240e"
      ctx.fillText(initials, x, y + 0.5)
      this.targets.push({ kind: "witness", label, account, lat, lng, x, y, radius: half + 2 })
    }
    ctx.restore()
  }

  /** A small point out of a witness's mark, its middle at `x`, `y`, towards `way`. */
  private paintPointer(x: number, y: number, way: number, half: number): void {
    const { ctx } = this
    const reach = half + 6
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(way) * reach, y + Math.sin(way) * reach)
    ctx.lineTo(x + Math.cos(way + 1.2) * 6, y + Math.sin(way + 1.2) * 6)
    ctx.lineTo(x + Math.cos(way - 1.2) * 6, y + Math.sin(way - 1.2) * 6)
    ctx.closePath()
    ctx.fillStyle = ObserverMapRenderer.WITNESS_COLOR
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "rgba(0, 0, 0, 0.8)"
    ctx.stroke()
  }

  /**
   * Where they are at the playhead. Last, and over everything, because it is the one mark that
   * moves while the recording plays.
   *
   * A RING when they are standing on a named moment, a disc otherwise — and that is not a
   * decoration. A milestone is a moment in the observer's own account, so the playhead sits exactly
   * on one every time the recording reaches it; a filled dot there covered the very letter that
   * says which moment it is. Ringing the marker instead says both things at once: this is where
   * they are, and this is what was happening.
   *
   * "Standing on" means the same PLACE, within a few metres, not merely inside the marker's disc
   * — see ON_MARKER_M.
   * The moment itself stays current long after he has left its spot (that is what a milestone is,
   * held until the next), so distance is the only thing that can say he has moved off it.
   */
  private paintObserver(frame: ObserverMapFrame, position: { lat: number; lng: number }): void {
    const { ctx } = this
    const at = this.toCanvas(frame.bounds, position.lat, position.lng)
    if (frame.observerLabel) {
      this.targets.push({ kind: "observer", label: frame.observerLabel, account: frame.observerAccount, lat: position.lat, lng: position.lng, x: at.x, y: at.y, radius: 8 })
    }
    const onMarker = frame.markers.some(marker => {
      if (!marker.current) return false
      const away = geoToLocalMeters(marker.lat, marker.lng, position.lat, position.lng)
      return Math.hypot(away.x, away.z) <= ObserverMapRenderer.ON_MARKER_M
    })
    ctx.beginPath()
    ctx.arc(at.x, at.y, onMarker ? ObserverMapRenderer.MARKER_RADIUS_PX + 2.5 : 5.5, 0, Math.PI * 2)
    if (!onMarker) {
      ctx.fillStyle = "#ff5a3c"
      ctx.fill()
    }
    ctx.lineWidth = 4
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)"
    ctx.stroke()
    ctx.lineWidth = onMarker ? 3 : 2.5
    ctx.strokeStyle = onMarker ? "#ff5a3c" : "#fff"
    ctx.stroke()
  }

  /** How near the north mark a pointer has to be: a finger's width, since it is pressed. */
  private static readonly NORTH_REACH_PX = 18

  /** Which way north is. Cheap, and without it the cone is a shape rather than a bearing. Its letter stays upright below. */
  private paintNorth({ northLabel }: ObserverMapFrame): void {
    const { ctx } = this
    const x = this.width - 14
    const y = 16
    const north = this.angleOf(0)
    const [across, down] = [Math.cos(north), Math.sin(north)]
    // Along the arrow from its middle, and aside of it.
    const at = (along: number, aside: number) => [x + across * along - down * aside, y - 2 + down * along + across * aside] as const
    if (northLabel) {
      // What is pressed stands out of any map, a pale one too, as a button does.
      ctx.beginPath()
      ctx.arc(x - 1, y + 2, 14, 0, Math.PI * 2)
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(...at(7, 0))
    ctx.lineTo(...at(-7, -4.5))
    ctx.lineTo(...at(-4, 0))
    ctx.lineTo(...at(-7, 4.5))
    ctx.closePath()
    if (northLabel) this.targets.push({ kind: "north", label: northLabel, lat: 0, lng: 0, x, y: y + 3, radius: ObserverMapRenderer.NORTH_REACH_PX })
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)"
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)"
    ctx.lineWidth = 1
    ctx.fill()
    ctx.stroke()
    ctx.font = "bold 11px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    ctx.strokeText("N", x, y + 6)
    ctx.fillText("N", x, y + 6)
  }

  /**
   * How far across the map really is, and whose photograph it is.
   *
   * Together, because they share one strip along the bottom and the licence text is long enough to
   * wrap: laid out separately, whichever was drawn second covered the other.
   *
   * The scale is the difference between an illustration and a measurement. "He was four hundred
   * metres from the object" is a claim a reader can hold against this only if the map states its
   * own scale, and the scale changes with every recording, since the box is fitted to each
   * observer's own path.
   */
  private paintFooter(bounds: GeoBounds, attribution?: string): void {
    const { ctx } = this
    ctx.font = "11px sans-serif"
    ctx.textBaseline = "bottom"
    const lines = attribution ? this.wrap(attribution, this.width - 20) : []
    let y = this.height - 4
    ctx.textAlign = "right"
    for (const line of lines.slice().reverse()) {
      this.paintOutlinedText(line, this.width - 6, y)
      y -= 13
    }
    const centerLat = (bounds.south + bounds.north) / 2
    const widthM = Math.abs(geoToLocalMeters(centerLat, bounds.east, centerLat, bounds.west).x)
    const metersPerPx = widthM / this.width
    const barM = ObserverMapRenderer.SCALE_STEPS_M.find(step => step / metersPerPx <= this.width / 3)
    if (barM === undefined) return
    const barPx = barM / metersPerPx
    const x = 8
    const barY = y - 3
    ctx.lineWidth = 3
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)"
    ctx.beginPath()
    ctx.moveTo(x, barY)
    ctx.lineTo(x + barPx, barY)
    ctx.stroke()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)"
    ctx.stroke()
    ctx.textAlign = "left"
    this.paintOutlinedText(barM >= 1000 ? `${barM / 1000} km` : `${barM} m`, x, barY - 3)
  }

  /** Dark outline under white fill, the same reason the path is drawn twice: nothing can be assumed
   * about the colour of a photograph nobody has looked at yet. */
  private paintOutlinedText(text: string, x: number, y: number): void {
    const { ctx } = this
    ctx.lineWidth = 3
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)"
    ctx.strokeText(text, x, y)
    ctx.fillStyle = "#fff"
    ctx.fillText(text, x, y)
  }

  /** Greedy word wrap at the current font — the licence text is fixed and long, and the panel is as
   * narrow as a reader's column allows. */
  private wrap(text: string, maxWidth: number): string[] {
    const lines: string[] = []
    let line = ""
    for (const word of text.split(" ")) {
      const candidate = line ? `${line} ${word}` : word
      if (line && this.ctx.measureText(candidate).width > maxWidth) {
        lines.push(line)
        line = word
      } else {
        line = candidate
      }
    }
    if (line) lines.push(line)
    return lines
  }
}
