/** Mean exponential density along a straight segment, symmetric in its endpoints.
 * Factoring out the lower endpoint avoids subtracting two nearly equal densities.
 * For 0 <= x < .05, the omitted Taylor remainder is at most x^5/720 (<4.35e-10),
 * below one Float32 ulp of this factor. Inputs are scene-scale finite heights,
 * a finite exponential density, and a positive scale height.
 */
export const EXPONENTIAL_MEAN_DENSITY_GLSL = `
float aerialMeanDensity(float from, float to, float scaleHeight) {
  float x = abs(to - from) / scaleHeight;
  float density = exp(-min(from, to) / scaleHeight);
  if (x < 0.05) return density * (1.0 - x * (0.5 - x * (1.0/6.0 - x * (1.0/24.0 - x/120.0))));
  return density * (1.0 - exp(-x)) / x;
}
`
