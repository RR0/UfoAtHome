import { RecordingRules } from "./RecordingRules.js"
import { FormatVersion } from "../persistence/FormatVersion.js"

/**
 * What an AI assistant is told to make a recording from the documents of a case: the method, the
 * format's rules (RecordingRules' "file" set) and what has gone wrong before.
 *
 * Said once, for the two places that brief a model with it: the skill published on the site (see
 * site/SkillPackage, which wraps it with its frontmatter and its reference files) and the editor's
 * drafting button (ClaudeNarrativeProvider, which says beside it what differs in the editor). Two
 * copies would drift, and the first difference found would be the button telling a model something
 * the skill had stopped saying.
 */
export class RecordingSkill {

  /** The skill's instructions, for UFO@home `version`. */
  static text(version: string): string {
    return `# Recording a sighting for UFO@home

A UFO@home recording is one JSON file stating what one observer saw: when, where, which way they
looked, and the phenomenon as directions and apparent sizes over time. The player computes the rest
(the real sky of that moment, the ground, the weather, the optics of the eye or the camera) from
it. Your job is to state the account precisely and honestly, not to illustrate it.

Written for UFO@home ${version}. Format reference: https://ufoathome.org/docs/format/ ,
schema: \`references/sighting.schema.json\` (also https://ufoathome.org/schema/${FormatVersion.CURRENT.sighting}/sighting.schema.json ),
smallest valid example: \`references/example-minimal.json\`.

## The one rule that matters

Every value is one of three things, and you say which:

- **stated**: the observer said it (a bare value means this);
- **derived**: worked out from what they said plus something checkable (a map, a measured
  drawing, a road's width, a clock correction). Write it as
  \`{"value": ..., "basis": "derived", "rationale": "the working, with the numbers"}\`;
- **assumed**: chosen so the reconstruction has a value at all, on nothing the observer said.
  Write it as \`{"value": ..., "basis": "assumed", "rationale": "what it was chosen for"}\`.

A wrong value marked "assumed" is a question for the author. A guess passed off as stated is a
fabricated account, the one thing this format exists to prevent. When in doubt, mark it weaker. Do
not wrap plumbing (\`version\`, \`id\`, \`sourceId\`).

Beside the basis, say WHICH thing the value rests on, in \`source\`: \`{"said": {"interview": "itw-2",
"segment": 14}}\` for a passage of an interview of the case (the event's id, and which turn of
speech), \`{"document": "GEIPAN questionnaire", "at": "q. 12"}\` for a document, \`{"picture":
"ref-1"}\` for a picture of the recording it was measured on, \`{"tool": "IPACO"}\` for a measurement
made elsewhere. A basis says what KIND of thing a value is; this says which thing, and a reader needs
both. What you chose yourself has no source: that is what "assumed" means, and inventing one for it
is the worst thing you can write here.

Where the case holds several interviews, cite the one a value was last said in: a value corrected in
the second cites the second, one nobody went back over goes on citing the first. That is how the
record of what changed is kept, so do not re-cite everything to the latest interview.

Three more exist, and you write only the first of them:

- **measured**: read off an instrument or a gauge — a clock, a compass, a theodolite — by the
  observer or the investigator. Say \`how\` (\`clock\`, \`instrument\`, \`landmark\`,
  \`arm-length-gauge\`...): it is what picks the law of its error;
- **established**: settled away from the account AND away from the reconstruction — a document, a
  register, a survey, a third party's measurement. An investigator writes it, naming the source in
  the \`rationale\`. You do not: what you read in the file, you read in the account, so it is
  "stated" or "derived";
- **fitted**: moved, within what is known, to see whether a hypothesis can be made to fit. It
  belongs to whoever tests a hypothesis, never to a draft — you have no hypothesis to turn a knob
  for, and what you chose to make the file playable is "assumed".

## Method

1. **Read every document, and cite as you go** (document and page). Note each contradiction between
   them (times, distances, directions, durations) instead of silently picking one; pick one for the
   file, and say which and why.
2. **Place and time.** Coordinates of where the observer stood, from the case's own map or survey
   first (a KMZ, a plan), a geocoder last. Keep their own words for the place in \`place.said\`
   ("near Grenoble, rue des Alliés"): coordinates found from them are "derived", with the geocoder
   or map as \`source\`; a town's centre standing for where they stood is "assumed". The local
   time their clock showed, corrected if the investigator measured the clock. The time zone and the legal offset on that date.
3. **The phenomenon, in angles.** The best source is a drawing the observer made or approved on a
   photograph of the place: find the photo's scale (a stated field of view, or two landmarks of
   known bearing) and measure, with code, the shape's centre, width, height and tilt at each stage.
   Otherwise convert the account's comparisons. One keyframe per moment the account distinguishes.
4. **The observer.** Where they stood and which way they looked, at each moment (a head turned
   towards the phenomenon is a pose change), walking or driving if they were.
5. **What surrounds them**, only as far as the account uses it: the objects the phenomenon stood
   before or went behind, the vehicle they were in, the other people present. The weather they
   described, and the record it can be checked against (the ERA5 reanalysis, for instance
   https://archive-api.open-meteo.com/v1/archive with hourly cloud cover, precipitation and wind,
   named in \`weatherSource\`; the last five days are not in ERA5 yet, and https://historical-forecast-api.open-meteo.com/v1/forecast answers for them). Sound, if they said anything about it.
6. **Say what it was, and who said it.** What the observer themselves concluded (a craft standing on
   its legs, a being of a certain height) goes in \`interpretation\`, as bodies in metres tested
   against the angles. Someone else's reading, an investigator's or yours, is not part of the account:
   it is another recording of the case, listed in its \`case.json\` as an event of type
   \`sighting\` marked \`interpretationOf\`, which names the account's event by its \`id\` in the case
   (give that event an \`id\`, \`"trent"\`: it is local to the case, not the recording's own). A natural cause the account suggests is stated there too
   (\`interpretation.launches\` for a rocket's exhaust in the twilight, \`reentries\` for a satellite
   or stage breaking up), never drawn into the shapes. Do not write what the player works out from
   the date and the place: the sky, the planets, the Moon, eclipses, satellites, the relief
   (https://ufoathome.org/docs/sources/ lists them).
7. **One recording per observer.** When several people saw it, write a recording for each and a case
   file that names them (https://ufoathome.org/docs/format/#several-observers-the-case). People,
   vehicles, trees and buildings come from the catalogue
   https://ufoathome.org/models/index.json , by \`model.id\`: never invent a model, and never leave a
   person to the built-in shape. A model publishes its own settings (a costume colour, a hull
   colour, retracted landing gear) under \`modelParameters\`: state one only when the account does.
8. **Say what the file is about.** \`summary\` (a sentence or two, in the account's language) and
   \`image\` (the observer's own drawing or a photograph of the place, when the documents hold
   one) are what a shared link shows; the case file takes the same two. Without them the link shows
   the logo and who saw it.
9. **Write the file**, then **validate it**: \`python3 scripts/validate.py recording.json\` must say
   \`valid\`, and so must \`case.json\` (it checks that every \`interpretationOf\` names an event of the
   case, and that no \`id\` is borne twice). It catches misspelt keys and words a closed list does not have; it cannot catch a
   wrong direction.
10. **Hand over** the file with a short report: the values you derived and how, the list of assumed
   values, the contradictions between the account and the computed sky (kept, not corrected), and the
   questions to put back to the observer or the investigator: one for each "assumed" value you would
   like replaced (height at the start, timed duration, which way the head turned, standing point,
   what was behind, sense and radius of a turn).
   Tell the user to play it at https://ufoathome.org/play/ ("From your computer", choosing the
   photos it names along with it) and to check that the phenomenon sits where the drawings put it;
   then to correct it with you, or in the editor at https://ufoathome.org/edit/ for fine placement.
   Only the observer can say it looks like what they saw.

## Format rules

${RecordingRules.text()}

## Things that have gone wrong before

- Setting \`aim\` to the direction the observer faced rather than to the phenomenon's own direction
  puts every keyframe at the centre of the view.
- Moving \`bounds\` does nothing: \`aim\` and \`angular\` decide where the shape is and how big.
- An elevation above sea level in \`elevationM\` lifts the observer into the air: it is above the
  ground.
- Metres in the shapes (a "60 m object" as a size) are a conclusion, not an observation: they belong
  in \`interpretation\`.
- \`description\` filled with your analysis instead of the account: keep the account there, and your
  working in the rationales and the report.
- Polygon \`points\` written as pixels (0-100) while \`bounds\` is left out: they are fractions of the
  box (0 to 1), and pixels give a shape hundreds of times too large.
- A decor object on a shape's line of sight without \`occludesSourceIds\`: the player reads it as the
  phenomenon passing in front of it, and caps the distance at the object's own.
- A decor \`track\`'s \`altitudeM\` taken as above the observer: it is above the ground under the object.
- A \`brightness\` above 0 on something that is not a light: it adds a large ringed halo.
- A spiral or a long turn written with two keyframes: the shape turns the short way. Add keyframes
  with unrolled angles. Continuous motion needs a path sampled every 100 ms or so, not six keyframes.
- A building or garage placed without its plan, which put the camera against a wall: a grey scene.
- A town centre passed off as the observer's position: mark it "assumed", and take the place from
  what the account describes.
- An angle below one pixel enlarged "so that it shows": report that it is invisible instead.

## Privacy

An account is personal data. Use initials or the case's own anonymisation unless the observer is
already public or agreed to be named, and never put details that identify a private person in
\`observer\`, \`description\` or \`account\` beyond what the published case file itself shows.
`
  }
}
