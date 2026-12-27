import { Messages } from "../../../i18n/MessageCatalog.js"

/**
 * The words of DecorParameterSets's and DecorBaseParameterSets's parameters, by the keys its specifications state in place of a label, a hint, a group (see
 * ParameterTexts.resolve): one chunk per language (see MessageCatalog).
 */
export interface DecorParameterTexts {
  front: string
  behind: string
  left: string
  right: string
  frontLeft: string
  frontRight: string
  behindLeft: string
  behindRight: string
  windows: string
  building: string
  bridge: string
  railing: string
  overheadLine: string
  properties: string
  floors: string
  upperStoriesAboveTheGround: string
  walls: string
  wallColour: string
  theColourOfTheWalls: string
  facade: string
  aHouseS: string
  aHouseSAWindowEvery: string
  oldBuilding: string
  church: string
  bareWall: string
  noFacade: string
  roof: string
  flat: string
  flatTheBoxTwoSlopes: string
  twoSlopes: string
  fourSlopes: string
  dome: string
  rise: string
  howFarTheRidgeStands: string
  ridgeAlong: string
  theWidth: string
  theDepth: string
  roofColour: string
  opacityOfTheWindowOn: string
  engineSound: string
  engine: string
  whetherTheVehicleIsHeard: string
  silentParked: string
  car: string
  van: string
  truck: string
  motorcycle: string
  unknown: string
  loudness: string
  againstAnOrdinaryOneOf: string
  theirOwnRecordingURL: string
  theirOwnObservation: string
  theirOwnObservationHint: string
  noObservationOfTheCase: string
  sound: string
  noiseInFlight: string
  whatItSoundsLikeWhile: string
  silentAsTheModel: string
  asTheModel: string
  span: string
  metresOfOpenSpanUnder: string
  deckThickness: string
  height: string
  postSpacing: string
  rails: string
  poles: string
  whichEndsStandOnA: string
  both: string
  start: string
  end: string
  noPoles: string
  strandThickness: string
  poleHeight: string
  emptyHalfAMetreOver: string
  object: string
  name: string
  position: string
  altitude: string
  heading: string
  colour: string
  width: string
  length: string
  n3DModel: string
  noModelBuiltInShape: string
  off: string
  /** A room's lamp kept dark (see the menu of a window). */
  lampOff: string
  positionLights: string
  dippedBeam: string
  mainBeam: string
  fogLamps: string
  state: string
  lit: string
  headlights: string
  lights: string
  noLights: string
  steering: string
  steeringLeft: string
  steeringRight: string
  indicators: string
  indicatorLeft: string
  indicatorRight: string
  hazardWarning: string
  engineRunning: string
  engineStopped: string
  headlightsAuto: string
  witnessLocation: string
  notPresent: string
  aircraftNarrowBodyAirliner: string
  aircraftWideBodyAirliner: string
  aircraftRegionalJet: string
  aircraftTurboprop: string
  aircraftBusinessJet: string
  /** A supersonic airliner, the Concorde. */
  aircraftSupersonicAirliner: string
  aircraftLightPistonAircraft: string
  /** A large piston-engined aircraft: a fighter of the Second World War, a DC-3, a DC-4. */
  aircraftHeavyPistonAircraft: string
  aircraftLightHelicopter: string
  aircraftMediumHelicopter: string
  aircraftHeavyHelicopter: string
  aircraftMilitaryJet: string
  aircraftUltralight: string
  aircraftDrone: string
  aircraftGlider: string
  aircraftSilent: string
  interior: string
  looksToward: string
  throughThatWindow: string
  window: string
  /** What a building's Window part says until one of its windows is clicked. */
  open: string
  shutters: string
  shuttersOpen: string
  shuttersClosed: string
  closedShuttersHideThe: string
  curtains: string
  curtainsAssumed: string
  aSheerOneLetsThe: string
  noCurtains: string
  sheer: string
  opaque: string
  lamp: string
  byTheHour: string
  whetherALampIsOn: string
  on: string
  brightness: string
  varied: string
  dim: string
  normal: string
  bright: string
  lightColour: string
  aBulbSWarmLight: string
  warm: string
  cold: string
  lampGroup: string
  lampFlux: string
  lampFluxHint: string
  lampTemperature: string
  lampTemperatureHint: string
  lampshade: string
  lampshadeHint: string
  traffic: string
  roadSurface: string
  paved: string
  gravel: string
  dirt: string
  vehiclesPerMinute: string
  vehiclesPerMinuteHint: string
  trucksPerMinute: string
  trafficSpeed: string
  fromSurveyedRoad: string
  fromSurveyedRoadHint: string
  drawnByHand: string
  unnamedRoad: string
  standingPlants: string
  standingPlantsHint: string
}

export const DECOR_PARAMETER_TEXTS = Messages.catalog<DecorParameterTexts>({
  en: () => import("./DecorParameterTexts_en.js").then(m => m.decorParameterTexts_en),
  fr: () => import("./DecorParameterTexts_fr.js").then(m => m.decorParameterTexts_fr),
  es: () => import("./DecorParameterTexts_es.js").then(m => m.decorParameterTexts_es),
  it: () => import("./DecorParameterTexts_it.js").then(m => m.decorParameterTexts_it)
})
