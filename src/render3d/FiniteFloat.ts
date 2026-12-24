/** IEEE Float32 exponent checks, equivalent to !(isnan(x) || isinf(x)).
 * Keep invalid data rejection independent of arithmetic on the value itself.
 * These predicates do not certify the accuracy of surrounding GPU arithmetic.
 */
export const FINITE_FLOAT_GLSL = `
#ifndef AERIAL_FINITE_FLOAT
#define AERIAL_FINITE_FLOAT
bool aerialFiniteFloat(highp float x){return (floatBitsToUint(x)&0x7f800000u)!=0x7f800000u;}
bool aerialFiniteFloat(highp vec2 x){return all(notEqual(floatBitsToUint(x)&uvec2(0x7f800000u),uvec2(0x7f800000u)));}
bool aerialFiniteFloat(highp vec3 x){return all(notEqual(floatBitsToUint(x)&uvec3(0x7f800000u),uvec3(0x7f800000u)));}
bool aerialFiniteFloat(highp vec4 x){return all(notEqual(floatBitsToUint(x)&uvec4(0x7f800000u),uvec4(0x7f800000u)));}
#endif
`
