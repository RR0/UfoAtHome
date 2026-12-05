import type { SaidText } from "./SaidText.js"

/**
 * What a picture of the place is: a photograph, or a full-turn panorama.
 *
 * A "photo" is what an ordinary camera makes — a rectilinear image whose field is the lens's — and
 * is laid over the scene as a flat panel at that field. A "panorama" is an equirectangular image
 * covering the whole sphere (a 360° camera, a stitched turn on the spot), and is laid over it as a
 * sphere. A "video" is a photo that moves: the same panel, showing the frame of the instant the
 * timeline is at, and turning with the camera that took it (see SceneReference.registrationTrack).
 */
export type ReferenceKind = "photo" | "panorama" | "video"

/**
 * Which way the picture was pointed — the whole of what it takes to lay it over the scene, and
 * nothing but angles: a picture is a field of directions from one point, and a direction is what
 * this project stores about anything (see BaseShape.angular for the phenomenon's own).
 *
 * The same three angles an ObserverPose holds, and for the same reason: a photograph IS a pose,
 * the camera's own. Registering a picture on the rendered relief — lining its horizon up with the
 * rendered horizon, its landmarks with the rendered ones — is what MEASURES these, where a pose
 * typed by hand only states them. That is the point of the exercise: a heading a reader could only
 * take the observer's word for becomes one a reader can check against a picture.
 */
export interface ReferenceRegistration {
  /** Degrees clockwise from true north, the direction the picture's centre looks at. */
  headingDeg: number
  /** Degrees above the local horizontal, positive up. */
  pitchDeg: number
  /** Degrees the picture is tilted about its own axis, positive clockwise as it is looked at —
   * see ObserverPose.rollDeg. Absent means level. */
  rollDeg?: number
  /**
   * The picture's VERTICAL field, degrees — what the lens took in top to bottom, its horizontal
   * field following from the image's own aspect ratio. A panorama ignores it: it covers everything.
   *
   * A parameter of the registration rather than something read off the file, because most pictures
   * of a place carry no lens data at all — a magazine scan, a print, a screenshot — and a field
   * chosen so that the landmarks line up is as much a measurement as the heading is.
   */
  fovDeg: number
}

/**
 * Which way a video's camera was pointed at one instant of the timeline: a film is lined up frame by frame, since what makes it worth
 * laying over the scene is often how its camera moved against what it filmed. The field is optional: most films keep theirs.
 */
export interface ReferenceRegistrationKey {
  /** The instant of the timeline, milliseconds. */
  t: number
  headingDeg: number
  pitchDeg: number
  rollDeg?: number
  /** Absent keeps the field of the reference's own registration. */
  fovDeg?: number
}

/**
 * Which part of a video's file is laid over the scene, and how fast: a film as it reaches us is often an extract of a broadcast, with its
 * cuts, its replays and its slow motion, of which one stretch is the camera's own.
 */
export interface ReferenceVideoClip {
  /** Where the stretch starts in the file, seconds. Absent is the start of the file. */
  fromS?: number
  /** Where it ends in the file, seconds. Absent is the end of the file. */
  toS?: number
  /** How many seconds of the file make one second of the observation: 0.5 for a stretch the broadcast slowed down twice. Absent is 1. */
  rate?: number
}

/**
 * One detail of the place named in the picture and in the rendered scene — a tree that hid the
 * thing, a fence, a church tower: the same point, twice.
 *
 * What lines the picture up (see PictureRegistration): two of them turn it to fit, three or more
 * fit its field too. Kept in the recording rather than in the editor's own memory, because they
 * are the working of a measurement: the heading a picture gives once it fits is only as good as
 * the landmarks it fits on, and a reader has to be able to see them, move one, and get the same
 * answer.
 */
export interface PictureLandmark {
  id: string
  /** What the detail is — "Arbre masquant", "barrière". Translatable — see SaidText. */
  label?: SaidText
  /** Where it is on the picture, 0..1 from the top-left corner. */
  picture: { u: number; v: number }
  /** Where it is from the observer, in the scene. */
  scene: { azimuthDeg: number; altitudeDeg: number }
  /**
   * For a video, the instant of the timeline it was named at, in milliseconds: the picture there is that frame, and it lines the video up at
   * that instant only (see SceneReference.registrationTrack). Absent for a still picture.
   */
  t?: number
}

/**
 * A picture of where it happened, laid over the reconstruction so the two can be compared.
 *
 * Why it exists: everything the scene draws is computed — the relief from an elevation model, the
 * sky from the ephemeris, the decor from what an author placed — and a reader looking at it has no
 * way to tell a faithful reconstruction from a plausible one. A photograph of the same place does
 * that: laid over the render at an opacity a reader can vary, every tree the model does not know,
 * every ridge the thirty-metre relief smoothed away, and the phenomenon drawn over both of them,
 * is one picture. When the photograph carries the phenomenon itself — a observer's own picture, or
 * an investigator's sketch of the trajectory drawn on a view from the spot — the comparison is
 * the account against the reconstruction, which is the whole reason to reconstruct.
 *
 * Not decor, deliberately. A decor object is a thing in metres standing in the scene, tested
 * against the depth of everything else; a picture is a field of directions from one point, valid
 * from that point alone, and nothing in the scene may hide it or be hidden by it. What it may do
 * is bound: the day a horizon line traced on it hides what passed below it, metres will come back
 * from it the way they come back from a decor crossing (see SizeEstimate) — but that is a later
 * statement, made on it, not by it.
 */
export interface SceneReference {
  /** Stable id, what the editor's own list and a future trace on the picture name. */
  id: string
  kind: ReferenceKind
  /**
   * Where the picture is: an address, or the picture itself as a `data:` URL.
   *
   * An address is preferred — a recording stays a few kilobytes, and rr0.org's own case pictures
   * are served to any origin. A `data:` URL is what a picture uploaded from a reader's own disk
   * becomes, so that the recording stays self-contained the way its embed snippet promises; it
   * costs the file the picture's own size, and the editor says so past a few hundred kilobytes.
   * Either way the bytes have to be readable across origins, since they are drawn by WebGL.
   */
  src: string
  /** What to call it — "Vue depuis le muret, fin été 1968". Translatable — see SaidText. */
  title?: SaidText
  /**
   * Who made it and on what terms — shown wherever the picture is, because a credit that is not
   * displayed is not a licence (see DataSource for the same rule on the data). */
  credit?: string
  /** Where that credit points: the source page, the licence. */
  creditUrl?: string
  /**
   * The instant of the timeline it was taken at, milliseconds, for a picture made DURING the
   * observation — by the observer, or by whoever was there. Absent for a picture of the place made
   * at some other time, which is most of them: an investigator's, a passer-by's, a street-level
   * capture years later. The distinction is what the picture can be compared with: a picture of
   * the place is compared with the scene, a picture of the sighting also with the phenomenon, and
   * only at its own instant.
   *
   * For a video, the instant of the timeline at which its stretch starts (see video). Absent is the start of the timeline.
   */
  t?: number
  /**
   * Where it was taken from — the one point its registration holds for.
   *
   * The picture is stood at the observer's eye (see ReferenceSystem), which is right while the
   * observer is where the camera was and wrong as soon as they walk away: its foreground slides off
   * the scene's, then its landmarks do. Stating the point lets the player fade the picture out as
   * the observer leaves it and back in as they return, rather than keep showing a comparison that no
   * longer holds. Absent means nobody said, and then the picture is never faded — the behaviour a
   * recording from before this field keeps.
   */
  from?: { lat: number; lng: number }
  /**
   * Whether somebody drew on it — a trajectory, an outline, an arrow — so that what the picture
   * shows of the phenomenon is a statement made afterwards, not a thing the camera recorded.
   * Cussac's own is one: the sphere and its spiral drawn by hand on a 1968 view from the spot.
   */
  drawing?: boolean
  /**
   * How much of it shows, 0 to 1 — the starting point of the reader's own slider, since the
   * comparison is made by sliding: all picture, all render, and the registration checked at every
   * step between.
   */
  opacity: number
  /** For a video, which part of its file, and how fast. Absent is all of it, as it is. */
  video?: ReferenceVideoClip
  /**
   * The registration. For a video lined up at several instants, what it starts from: registrationTrack says where it is at each.
   */
  registration: ReferenceRegistration
  /**
   * For a video, which way its camera was pointed at the instants it was lined up at, in the order of the timeline: held before the first
   * and after the last, interpolated between. Absent means the camera did not move, or nobody has said how.
   */
  registrationTrack?: ReferenceRegistrationKey[]
  /** The details it was lined up on — see PictureLandmark. Absent means none named yet. */
  landmarks?: PictureLandmark[]
}

/** What a picture starts as before anybody registers it: level, straight ahead of the observer,
 * an ordinary lens's field. */
export const DEFAULT_REFERENCE_OPACITY = 0.5
export const DEFAULT_REFERENCE_FOV_DEG = 40

/** Past this many bytes of `data:` URL the editor warns that the recording is carrying a picture
 * it would rather point at. */
export const REFERENCE_INLINE_WARNING_BYTES = 400_000
