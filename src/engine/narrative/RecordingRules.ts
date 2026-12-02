/**
 * Who a set of rules is written for.
 *
 * - "draft": the editor's own drafting button (ClaudeNarrativeProvider), which reads one account and
 *   answers with claims the editor applies. The editor derives the UTC offset from the time zone,
 *   keeps the account in `description`, and paints the shapes itself.
 * - "file": an assistant writing a whole recording that will be played as it is, with no editor
 *   between it and the player — the "Recording a sighting" skill published on the site.
 */
export type RulesAudience = "draft" | "file"

/** One convention, with what it says to each audience that needs it. */
interface Rule {
  draft?: string
  file?: string
}

/**
 * What a language model has to know about the recording format that the schema cannot tell it.
 *
 * Stated once for both of the places that brief a model: the drafting button in the editor, and the
 * skill a reader can install in their own assistant. They share most of it (angles, directions,
 * durations, decor, silence) and differ where what reads their output differs, so each rule says
 * what it says to whom. Two rules written twice drift apart; the first time these were, the
 * button's copy was found telling models that `elevationM` was above sea level (it is above the
 * ground, and a draft following it put the observer a hundred metres up) and to write an
 * `account.observerCount` the format does not have.
 */
export class RecordingRules {

  /**
   * The tags whose name is known in other languages — the ones worth reusing. Kept equal to the keys
   * of TagNames_fr by a test, not imported from it: this runs in the engine, and the translations
   * belong to the components.
   */
  static readonly KNOWN_TAGS = [
    "landing", "trace", "aerial observation", "project sign", "paralysis", "contact", "occupants",
    "close encounter", "photograph", "radar", "electromagnetic effect"
  ]

  private static readonly RULES: ReadonlyArray<Rule> = [
    {
      draft: `Sizes are ANGULAR, in degrees, and never metric — the format stores no physical size, because an
   observer perceives an angle and a size only follows from a distance nobody measured. Convert the
   comparisons an account gives: the full Moon and the Sun are both about 0.5 degrees across, a
   thumbnail at arm's length about 1.5, a fist about 10. Where the account gives no comparison, work
   from what a scene implies and say so: something "barring the road" spans a carriageway, so a
   5-6 m road seen from 20-100 m gives 3 to 15 degrees; take a value in that range and put the
   range in the rationale. That is "derived", not "stated".`,
      file: `Sizes are ANGULAR, in degrees (\`angular\`: {widthDeg, heightDeg}), never metric: the format stores
   no physical size, because an observer perceives an angle and a size only follows from a distance
   nobody measured. Convert the comparisons an account gives (the full Moon and the Sun about 0.5
   degrees across, a thumbnail at arm's length about 1.5, a one-euro coin about 1.5 at arm's length,
   a tennis ball about 6 if held out at arm's length, a fist about 10), or measure them: a
   drawing made on a photograph of the place, with a known field of view or a landmark of known
   bearing, gives degrees per pixel. Where nothing gives a size, work from what the scene implies
   and put the range in the rationale. Never inflate: an angle below one pixel is invisible, and
   that is a fact about the account to report, not something to enlarge so that the shape shows.
   If another document gives a larger figure (an interview years later), you may take it, but say
   which one you took and why.`
    },
    {
      draft: `Directions are \`aim\`: \`azimuthDeg\` clockwise from true north (north 0, east 90, south 180,
   west 270) and \`altitudeDeg\` above the horizon (horizon 0, zenith 90). Derive them where the
   geography allows — an observer driving towards a named village is looking along that bearing, and a
   phenomenon "barring the road" is on it. Where nothing bears on the altitude, assume something low
   and plausible rather than leaving the phenomenon undrawable, and mark it "assumed".`,
      file: `A shape is PLACED by \`aim\`, the direction of its centre in the observer's sky: \`azimuthDeg\`
   clockwise from true north and \`altitudeDeg\` above the horizon. Not the way the observer faced,
   which is the pose's heading and pitch. \`bounds\` (pixels) is recomputed on load from \`aim\` and
   \`angular\`; leave it out. \`angle\` tilts the shape, in radians, positive clockwise on screen.
   Derive directions from the geography where it allows (a map, the bearing of a road, a landmark
   the observer named); where nothing bears on the altitude, assume something low and plausible and
   mark it "assumed".`
    },
    {
      draft: `\`time\` (and \`endTime\`) is EDTF text, as RR0's events write it: \`"1964-04-24T17:45"\`, with EDTF's doubt where
   the account has one (\`"1965-07-01T05:45~"\` about, \`"1965-07-01?"\` uncertain). \`place\` is one place, its name fully
   qualified and its coordinates: \`{"name": "Socorro, Socorro County, New Mexico, USA", "locations": [{"lat": 34.06, "lng": -106.89}]}\`.
   Times are the local legal time at the place. State the IANA \`timeZone\` the observer's own clock
   was on ("Europe/Paris", "America/Denver") and NEVER \`utcOffsetHours\`: the editor works the
   offset out from that zone's own historical rules at that date, out of the platform's IANA
   database (see TimeZones.offsetHoursAt), and it is right about summer time as it was then rather
   than as it is now. Anything you computed there would be overwritten, and wrong more often.
   Choosing the zone is the part that needs reading the account, because a zone's BOUNDARIES have
   moved: Montgomery, Alabama is "America/Chicago", which observed summer time in 1948 while Alabama
   did not, so the zone that matches the observer is not always the one their coordinates fall in.`,
      file: `\`time\` and \`endTime\` are EDTF text (\`"1964-04-24T17:45"\`, \`"1965-07-01T05:45~"\`), as RR0's events write them;
   \`place\` is one place: \`{"name": "Socorro, Socorro County, New Mexico, USA", "locations": [{"lat": 34.06, "lng": -106.89}]}\`.
   Times are the local legal time at the place, as the observer's clock read it. Give the IANA
   \`timeZone\` their clock was on ("Europe/Paris") AND \`utcOffsetHours\`, the legal offset on that
   date, summer time included (+2 for France in June 2012, +1 in 1965): the player places the sky
   from the number alone, and without it approximates the offset from the longitude, which knows
   nothing of legal time. A time corrected by the investigator (a clock found fast) is "derived".`
    },
    {
      draft: `Duration: \`durationSeconds\` is the one length the reconstruction is played at, a bare number. When the
   account gives a vague length ("a few minutes", "five to ten"), write what was said in \`durationText\`,
   an ISO 8601 duration with the doubt EDTF has (\`"PT3M~"\`, about three minutes) or a range
   (\`"PT5M/PT10M"\`), AND the length to play at in \`durationSeconds\` (the duration, or the middle of the
   range), marked "assumed". Or give \`endTime\`, EDTF like \`time\`, with the approximation suffix:
   \`"1974-05-20T19:02~"\`.`,
      file: `Duration: \`durationSeconds\` is the one length the reconstruction is played at, a bare number. For a
   vague length ("a few minutes"), state it in \`durationText\` (an ISO 8601 duration with a doubt, \`"PT3M~"\`, or a
   range, \`"PT5M/PT10M"\`) and put the length chosen to play at in \`durationSeconds\`, with its provenance. Use
   \`durationSeconds\` alone for a length that was timed or bounded.`
    },
    {
      draft: `Give a keyframe only for a moment the account actually distinguishes — where it arrived, where it
   went, when it changed. Two to four is a normal first draft, and one is right for a phenomenon
   that never moved. Interpolation between them is the player's job.`,
      file: `\`timeline.keyframes\` is [{t, shapes: [{sourceId, shape}]}], t in milliseconds from the start of
   the recording. Give a keyframe only for a moment the account distinguishes (where it arrived,
   when it changed, where it went); the player interpolates between them. A keyframe need only
   restate what changes: every field a shape leaves out is held from the keyframe before. To make a
   shape vanish, appear or blink, add to \`events\` a \`vanish\`, an \`appear\` or a \`blink\` about it
   (\`who\` its \`sourceId\`, or its group's id), not keyframes: \`vanish\` and \`appear\` are at once at
   \`t\`, or gradual up to \`until\` when the account says it faded; \`blink\` takes \`onS\`, \`offS\` and
   \`off: { transparency: 1 }\`. A rotation of more
   than half a turn between two keyframes needs intermediate keyframes with unrolled angles, or the
   shape turns the short way round. Motion the account calls continuous or slowing down (a landing,
   a take-off) needs a path sampled about every 100 ms and eased, not six keyframes joined by
   straight lines, whose speed jumps at each one. \`milestones\` ([{t, label, note}]) name the
   moments the account itself names ("A", "B"), shown on the seek bar.`
    },
    {
      draft: `For each shape give only \`kind\` ("oval" or "polygon"), \`title\` (what the observer called it,
   in their language), \`angular\` and \`aim\`. Never a pixel box, a transparency or a halo: those
   are how a drawing is painted, they are derived from the angle and the direction on loading, and
   values for them would be numbers no one observed and no one could check.`,
      file: `A shape is \`kind\` "oval" or "polygon" (a polygon's \`points\` are stretched with its box: when you leave
   \`bounds\` out, as you should, write them as FRACTIONS of the box from 0 to 1, e.g.
   {"x": 0.26, "y": 0.98}; values written as pixels (0-100) are multiplied by the box's width and
   give a giant shape), \`title\` (what the observer called it),
   \`angular\` and \`aim\`. Add \`color\`, \`haloScale\` (a glow around it), \`brightness\` (0 a light
   you can look at, 1 one you cannot) and \`blur\` (0 hard edges, 1 none) only when the account
   describes them; left out, they assert nothing. \`brightness\` above 0 adds a dazzle veil, a large
   ringed halo: leave it at 0 on anything that is not a light.`
    },
    {
      draft: `NEVER write \`description\`. It is the account you were just given: it is what the observer said,
   it does not change because somebody read it, and anything you would put there instead belongs in
   the numbers the reading produced. Leave the field out of your answer entirely.`,
      file: `\`description\` is the account itself, in prose: what the observer said, in their words where the
   documents quote them, one string or one per language ({"fr": ..., "en": ...}). Not your
   analysis: measurements, contradictions and reasoning belong in the values, their rationales,
   and your report.`
    },
    {
      draft: `\`tags\` are stored in English whatever the account's language, because two recordings that share
   a tag have to match on it. Reuse the vocabulary already in use where it fits — {tags} — and pass
   classification codes and case references through unchanged ("RR3", "NL", "Blue Book 8729"),
   which read the same in every language.`,
      file: `\`tags\` are stored in English whatever the account's language, because two recordings that share
   a tag have to match on it. Reuse the vocabulary already in use where it fits ({tags}); pass
   classification codes and case references through unchanged ("RR3", "NL", "GEIPAN D1").
   \`paralysis\` changes the replay (the view is held still): use it only when the account says the
   observer could not move.`
    },
    {
      draft: `\`decor\` is the scenery around the observer, and \`eastM\`/\`northM\` are metres from where they
   stand. Something the observer is INSIDE — their own car, their kitchen — goes at 0,0 and carries
   \`observerSide\` ("front-left" for a European driver's seat), which is what puts the viewpoint
   within it. Anything they are NOT inside must be placed away from 0,0, or it is drawn on the lens.
   Give \`sizeM\` in metres ({widthM, lengthM, heightM}: about 1.7 x 4.2 x 1.4 for a 1970s family
   car) or leave it out for the primitive's own size. Add decor only for what the account names: an
   unmentioned streetlight is scenery nobody reported.`,
      file: `\`decor\` is the scenery the account names, and \`eastM\`/\`northM\` are metres from where the
   observer stood at the start. Something the observer is INSIDE (their car) goes at 0,0 and carries
   \`observerSide\` ("front-left" for a European driver's seat); anything else must be away from
   0,0, or it is drawn on the lens. Give \`sizeM\` ({widthM, lengthM, heightM}) where known. The
   relief and the roads of the map are drawn for you: add decor for what the account uses (the wood the phenomenon stood before, the car, the other people present, as kind
   "observer"). When the account says the phenomenon went behind something, that object's
   \`occludesSourceIds\` names the shape. The converse is a trap: a decor object that stands on a
   shape's line of sight WITHOUT declaring it is read as "the phenomenon passed in front of it", and the
   distance is capped by its own (a car 5 m away gave "at most 0.05 m" for a 6 m object). A distance is
   an inequality: in front of X is less than X's distance, behind X is at least that. A track's
   \`altitudeM\` is metres above the GROUND under the object, not above the observer (the eye is
   at \`elevationM\` + 1.6 m). Draw only what you can place: never a building or garage whose plan you do
   not have, and no real surroundings when the place is only known to about 0.1 degree; say so
   instead. Roads the map lacks go in \`roads\`. An obstacle that explains why the account describes what it does (a
   tree line the phenomenon went behind) may be added from a survey or open data, with its
   provenance. A decor of kind "entity" counts as seen; a companion who saw nothing is an
   "observer", placed only where the account puts them: someone in another vehicle whose type and
   position are unknown is left out and listed in your report, not drawn as a pedestrian in the road.
   The eye is 1.6 m above the ground plus the pose's \`elevationM\`: for a high seat (a tractor cab, a
   lorry), raise \`elevationM\` by the difference. A seat that is not a car's (a central seat) is
   \`observerSide\` "front". Standing decor sits on the ground; only a \`track\` lifts it.`
    },
    {
      draft: `\`observerTrack\` is where the observer stood and which way they faced, over time. One pose is
   normally enough. \`headingDeg\` is the direction they were LOOKING, same convention as \`aim\`,
   and it is what makes a shape's azimuth mean anything — an observer driving towards a named village
   faces that bearing. \`elevationM\` is metres above the local ground (0 for someone standing on it;
   the eye's own height is added), \`pitchDeg\` 0 for someone looking level, \`fovDeg\` about 60 for
   the naked eye.`,
      file: `\`observerTrack\` ({keyframes: [{t, pose}]}) is where the observer stood and which way they looked,
   over time: \`lat\`, \`lng\`, \`elevationM\` (metres above the local ground, 0 for someone standing
   on it: the eye's own height is added), \`headingDeg\` and \`pitchDeg\` (the direction they LOOKED,
   same conventions as \`aim\`), \`fovDeg\` (the vertical field shown, about 60 for the naked eye).
   A walk is a series of poses; a head turned towards the phenomenon is two poses a fraction of a
   second apart, the second where the look comes to rest: the player gives the turn its ease and the
   small swing past and back that ends a human look, so state no extra keyframe for them. An observer who follows a moving phenomenon looks 0.15 to 0.2 s behind it, so keep
   the gaze on the same path, sampled as densely, or it leaves the field. A recording made to show something (a sky test, a
   demonstration) and not to replay an account never holds still: from one keyframe to the next the look keeps moving, a slow pan
   along what is shown, a drift up or down, a few steps, and no stretch of more than about 3 s is the same view (a still view is a
   photograph, not a replay); an observer's own account keeps the stillness it states. \`instrument\` is "eye" unless a camera was used.`
    },
    {
      draft: `\`account\` is about the OBSERVERS and how their account travelled, not about the phenomenon.
   An account naming who was there says it in \`observerOccupation\` ("boulanger"), in their own
   words and never as a level, and each other person present is a \`decor\` object of kind
   "observer". But \`source\` and \`followedUp\` say how the report was OBTAINED, which no account
   of a sighting can tell you: leave them out rather than guessing, unless the text itself says an
   investigator came, or that it is a press cutting.`,
      file: `\`account\` is about the observer and how the account travelled: \`observerAgeYears\` (at the
   time), \`observerOccupation\` (in their words), \`source\` (how it reached whoever wrote the
   recording: on-site, interview, telephone, questionnaire, letter, social-media, press) and \`followedUp\`
   (whether they were gone back to). Where the account can be read goes in \`sources\`, in the
   shape of an RR0 source: [{type ("book" | "article", none for a web page or a post), title,
   authors, url, publication: {publisher, time}, index}]. Always give the documents you worked from. Each other person present is a \`decor\` object of kind
   "observer".`
    },
    {
      draft: `Silence is a statement. An observer who says the thing was silent is not an observer who said nothing
   about sound: write a \`soundTrack\` whose keyframe holds a sound of kind "none", and mark it
   "stated". An account that simply never mentions sound gets no soundTrack at all.`,
      file: `Absent is not zero. An observer who says the thing was silent gets a \`soundTrack\` whose keyframe
   holds a sound of kind "none"; an account that never mentions sound gets no soundTrack. The same
   holds for the weather: \`weatherTrack\` states what the observer saw of the sky (cover, rain,
   wind); when it comes from a record (ERA5, a METAR, a station), \`weatherSource\` names it.`
    },
    {
      draft: `\`lightPollution\` is how bright the night sky of the place is, towns and all: the zenith of a
   moonless night in magnitudes per square arcsecond (22 a natural sky, about 19 a suburb, 17 a city
   centre). Write it only from a figure: a Sky Quality Meter reading the observer gives ("stated"),
   or the World Atlas's "SQM" value for the place (Falchi et al. 2016), marked "derived" with the
   atlas named in the rationale. An observer who says the town's glow hid the stars has not given a
   figure: leave the field out, and say in your report that it should be looked up.`,
      file: `\`lightPollution\` (a number) is how bright the night sky of the place is, towns and all: the
   zenith of a moonless night in magnitudes per square arcsecond, as a Sky Quality Meter reads it or
   as the World Atlas of artificial sky brightness gives it ("SQM", Falchi et al. 2016). 22 is a
   natural sky, and absent means one. "derived" when looked up in the atlas (name it in the
   rationale), "stated" when the observer measured it. It brightens the sky, hides the Milky Way
   and takes stars away; never write a brighter sky than the source gives.`
    },
    {
      draft: `\`around\` is what made a noise around the observer, which an aircraft is heard against: \`cars\`,
   \`trucks\` (and buses), \`people\` and how many were \`talking\`, there at once within \`withinM\` metres
   (200 if absent), and \`roads\`, each { distanceM, vehiclesPerMinute, trucksPerMinute, speedKmh }. Write
   what the witness says, as they say it: "a few cars went by on the road fifty metres away" is a road; "there
   were two of us talking" is people. A figure the witness gives is "stated"; one you estimate from a vaguer
   word ("a busy road") is "assumed", with the word in the rationale. A witness who says nothing of it gets no
   \`around\`: never invent a town's traffic.`,
      file: `\`around\` (an object) is what made a noise around the observer: \`cars\`, \`trucks\`, \`people\`,
   \`talking\` (numbers, there at once within \`withinM\` metres, 200 if absent) and \`roads\` (each
   { distanceM, vehiclesPerMinute, trucksPerMinute?, speedKmh? }, 50 km/h if absent). Its noise is worked out
   from CNOSSOS-EU and added to the weather's: an aircraft is heard against it. Absent means a quiet place.`
    },
    {
      file: `A witness who flies says so with \`vehicle\` (its \`kind\` an aircraft kind: \`light-piston\`,
   \`airliner-narrow\`…): they then hear its cabin, and what is outside through its shell. An aircraft of the
   decor they stand within (a pilot in their cockpit) is taken as the one they ride when \`vehicle\` is absent,
   and is never heard as one passing them. Give a decor aircraft the \`aircraftSound\` of its machine when its
   model says none (\`airliner-supersonic\` for the Concorde, \`light-piston\` for a single piston engine):
   absent, it sounds like a narrow-body jet.`
    },
    {
      file: `A thermal camera (a drone's or an aircraft's sensor turret, the Department of War's PURSUE videos) is \`instrument\`
   "airborne-thermal-turret": it records the temperature of things, not their light (mid-wave infrared, black-hot, automatic gain),
   so it has no exposure, ISO, film, lens ghosts or shadows. Set its display only from what the video shows, in \`thermalDisplay\`:
   \`gain\` ("auto", "equalized", or "manual" with \`levelC\`, the °C at mid-grey, and \`spanK\`, the kelvins from black to white)
   and \`polarity\` ("white-hot", warmer lighter, or "black-hot", colder lighter); absent is the device's own. Its scene is drawn
   from the weather's \`temperatureC\` (air at 2 m, °C; 15 when absent), \`seaSurfaceTemperatureC\` (the sea's skin, from a daily
   analysis such as NOAA's OISST; the air's when absent) and \`relativeHumidity\`: give them from a record named in
   \`weatherSource\`, "derived". A body of a reading is at the air's temperature where it is, unless its \`thermal\` says
   {excessK: kelvins over the air (negative under), emissivity: 0 to 1, 0.95 when absent}: an engine's casing far over, a balloon's
   skin 0. Birds get 4 K for their plumage by themselves.`
    },
    {
      file: `A direction or a size read off a picture or a video (a spot followed from frame to frame through the picture's registration
   on the scene, as the editor's video analysis does in "Objects in the video") is "measured", with \`source\` {"picture": the
   reference's id}. A reading is then held to the instrument, not to an observer's estimate: a direction to 2° in elevation and 5° in
   heading, a size to the instrument's resolution at the field it framed (its detail, a thermal image's blur, diffraction), so state
   that \`fovDeg\` (a turret's zoom, from the video's overlay or whoever measured it). A size no larger than that resolution (a point a
   few pixels wide, the optics' own blur) is a bound only: the thing was no larger, and anything smaller makes the same image. Write
   the size measured, never one enlarged to show.`
    },
    {
      file: `The observer's own estimate in metres ("60 m long, 175 m away, 10 m up") is not an observation
   but a conclusion: it goes in \`interpretation\` (bodies in metres, see the format page), never in
   the shapes. When it contradicts the angles the observer measured, keep it anyway and say so in
   your report: the player's comparison is what shows the contradiction.`
    },
    {
      file: `Place the observer from the account's own description (the road, the property, the bearing of a
   landmark), not from the nearest village; when only a town centre is known, mark the place
   "assumed", not "derived". A shape drawn from a description (a crescent "tips down") rather than measured on the observer's
   sketch is "assumed", whole, in its envelope. Check coordinates before trusting them: a file placed 2.4 km from a field
   that photographs showed to be flat sat on an 11 % slope; a memorial is not the place where
   something happened. The \`{value, basis, rationale}\` envelope may wrap the whole \`{lat, lng}\`. When the account gives
   only a distance and a direction from a known point ("2 km west of the village"), move from that
   point by that bearing and distance, mark the result "assumed", and state the offset and the point it
   started from in the rationale: a bare village centre would be wrong, and a shifted one is honest only
   if it says it was shifted.`
    },
    {
      file: `Use the sky the account cites to pin and to check the time (a star at a stated azimuth and
   altitude, the Moon "up" or "down", a sunset), and report the mismatches; if you have no way to
   compute the sky, say the check was approximate or not made, never that it passed; do not correct the
   account to fit the computed sky, and do not delete a value that contradicts it. Check that a
   sentence is testimony before keeping it: "the Sun was still below the horizon" in a summary is not
   something the observer said. With several observers, share one clock and give each their own offset.
   Take the legal offset of THAT year, not today's (a weather service answering with \`timezone=auto\`
   gives today's rules).`
    },
    {
      file: `Do not invent a difference between observers, and do not flatten the ones stated: use a ratio
   an observer annotated on their own drawing for that observer only, and leave out what nobody
   said. The light-pollution atlas dates from 2015: do not apply it to an event decades earlier; omit
   the field and say so. Once written, cross-check your numbers against independent figures in the
   documents (a table of distances, a runway's axis), and report the residuals.`
    },
    {
      file: `Words: the person is an "observer" (a human and their instruments), what they gave is an
   "account", what is seen is a "phenomenon". Never "witness", "testimony", "object", "craft", "flew" or
   "landed" in a title, a summary, a rationale or your report, except in the observer's own words:
   naming an object already concludes there was one, and excludes a halo, a planet or a reflection.`
    },
    {
      file: `Before handing over, project where each shape and decor object should appear and compare with what
   the player draws, before touching any value: "misplaced" and "hidden by something" look alike, and
   a decor 8 m away that looked wrong was right and merely covered. Look at a close-up of the key
   moment instead of concluding from numbers. A grey or black scene is more often "not loaded" or a
   camera inside a wall than a data fault. Then list, in your report, the questions whose answers would
   replace each "assumed" value (height at the start, timed duration, which way the head turned, standing
   point, what was behind), because that list is what an investigator can act on.`
    }
  ]

  /** The numbered rules for `audience`, ready to be sent or printed. */
  static text(audience: RulesAudience): string {
    return RecordingRules.RULES
      .map(rule => rule[audience])
      .filter((text): text is string => text !== undefined)
      .map((text, index) => `${index + 1}. ${text.replace("{tags}", RecordingRules.KNOWN_TAGS.join(", "))}`)
      .join("\n")
  }
}
