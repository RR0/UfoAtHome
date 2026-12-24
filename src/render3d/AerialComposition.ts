import { ShaderChunk } from "three"
import { FINITE_FLOAT_GLSL } from "./FiniteFloat.js"

/** Optional native material hook, evaluated before transparent blending.
 * Apply aerialCorrectionShader to an opted-in material and supply
 * aerialPathCorrection in that material shader. A valid result is the full-ray signed RGB integral in current scene
 * linear units: sum integral (T_source - nativeUniformWeight) dC_source.
 * Source C retains signed RGB and includes native exposure, not a gamut clamp.
 * The provider owns path/depth/field/source/camera/target coherence and the
 * current error-budget check; a texture identity is not evidence of validity.
 * False means native rendering, never an uncertified/stale history value.
 *
 * The existing total-source clamp remains in the baseline (including its gamut
 * residual). Direct and multiple sources must not be clamped independently.
 * Only the final airlight clamp is deferred until after addition. The corrected
 * sky is composed directly, avoiding subtraction of a large legacy contribution
 * after it has already been added to the surface. Rejected/zero corrections use
 * the original composition. An enabled shader may reassociate Float32 operations;
 * include that rounding in its budget. Ground adjacency multiplies the corrected
 * sky by its remaining sky share, outside this helper.
 * A clamp is 1-Lipschitz; in real arithmetic the integral error is not amplified
 * by it or a sky share in [0,1]. Float32 allowances remain the provider's duty.
 * No material enables this hook by default. Fog-exempt materials never call it.
 */
export const AERIAL_CORRECTION_GLSL = `
#ifdef AERIAL_PATH_CORRECTION
${FINITE_FLOAT_GLSL}
bool aerialPathCorrection(vec3 ray, out vec3 integral);
bool aerialCorrectedSky(vec3 ray, vec3 rawAirlight, vec3 loss, out vec3 sky) {
  vec3 integral;
  if (!aerialPathCorrection(ray, integral)) return false;
  if (!aerialFiniteFloat(integral) || all(equal(integral, vec3(0.0)))) return false;
  sky = max(rawAirlight * loss + integral, vec3(0.0));
  return aerialFiniteFloat(sky);
}
#endif
`

/** Expand native fog only for this material. Call after AerialFog.install(), in
 * onBeforeCompile, then append the provider body/uniforms. Give the material a
 * customProgramCacheKey identifying that provider's GLSL, not its current data.
 * Ordinary materials retain their exact native shader text and binary-cache key.
 * Throws before mutation when a custom shader or fog implementation cannot be
 * transformed; the owner must retain native rendering for unsupported materials.
 */
export function aerialCorrectionShader(fragmentShader: string): string {
  const parsInclude = "#include <fog_pars_fragment>", fragmentInclude = "#include <fog_fragment>"
  if (fragmentShader.split(parsInclude).length !== 2 || fragmentShader.split(fragmentInclude).length !== 2
    || fragmentShader.includes("#define AERIAL_PATH_CORRECTION")) throw Error("Unsupported aerial correction shader")
  let pars = ShaderChunk.fog_pars_fragment, fragment = ShaderChunk.fog_fragment
  const replace = (text: string, from: string, to: string) => {
    if (text.split(from).length !== 2) throw Error("Native aerial fog correction contract changed")
    return text.replace(from, to)
  }
  pars = replace(pars, "vec3 aerialLight(vec3 ray) {", `${AERIAL_CORRECTION_GLSL}\nvec3 aerialLight(vec3 ray) {`)
  pars = replace(pars, "return max(mean, vec3(0.0));", "return mean;")
  // Retain every native term (including its original total-source clamp); only
  // the outer airlight clamp moves to the corrected integrated sky contribution.
  const ringReturn = /return max\(vec3\(0\.0\), (mean \+ mix\(a, b,[^;]+)\);/
  if ((pars.match(new RegExp(ringReturn.source, "g"))?.length ?? 0) !== 1) throw Error("Native aerial ring clamp contract changed")
  pars = pars.replace(ringReturn, "return $1;")
  fragment = replace(fragment, "vec3 airlight = aerialLight(vAerialWorld - cameraPosition);", `vec3 airlight = aerialLight(vAerialWorld - cameraPosition);
    vec3 aerialUnclamped = airlight;
    if (fogColor.through != 0.0) airlight = max(airlight, vec3(0.0));`)
  fragment = replace(fragment,
    "gl_FragColor.rgb = gl_FragColor.rgb * aerialKept + airlight * (1.0 - aerialKept);",
    `vec3 aerialSky;
    if (aerialCorrectedSky(vAerialWorld - cameraPosition, aerialUnclamped, 1.0 - aerialTransmittance, aerialSky)) {
      gl_FragColor.rgb = gl_FragColor.rgb * aerialKept + aerialSky * (1.0 - aerialGround);
    } else {
      gl_FragColor.rgb = gl_FragColor.rgb * aerialKept + airlight * (1.0 - aerialKept);
    }`)
  fragment = replace(fragment,
    "gl_FragColor.rgb = gl_FragColor.rgb * aerialTransmittance + airlight * (1.0 - aerialTransmittance);",
    `vec3 aerialSky;
    if (aerialCorrectedSky(vAerialWorld - cameraPosition, aerialUnclamped, 1.0 - aerialTransmittance, aerialSky)) {
      gl_FragColor.rgb = gl_FragColor.rgb * aerialTransmittance + aerialSky;
    } else {
      gl_FragColor.rgb = gl_FragColor.rgb * aerialTransmittance + airlight * (1.0 - aerialTransmittance);
    }`)
  return fragmentShader.replace(parsInclude, `#define AERIAL_PATH_CORRECTION\n${pars}`).replace(fragmentInclude, fragment)
}
