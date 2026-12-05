/**
 * What it takes to hear the road vehicles of a recording: the one the observer drove, the ones running around them, each with its cylinders and
 * its gears. Everything the scene needs ONLY when a recording has a vehicle to hear, which most never have.
 *
 * Its own module so that it is its own chunk, brought in by a dynamic import on the first vehicle heard (see SceneElement.loadVehicleRuntime),
 * as trafficRuntime is for aircraft. The scene itself keeps only what it needs to tell whether there is anything to load (see
 * SceneElement.hearsVehicles).
 */
export { VehicleAudio } from "../audio/VehicleAudio.js"
export { VehicleHearing } from "../engine/place/VehicleHearing.js"
