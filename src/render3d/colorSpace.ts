import { AddEquation, CustomBlending, Matrix3, OneFactor, SrcAlphaFactor, Vector2, ZeroFactor } from "three"
import type { Material, Texture } from "three"
import { EyeAdaptation } from "../engine/atmosphere/EyeAdaptation.js"


/**
 * Turning the light a scene computed into the numbers a screen expects.
 *
 * Every material in this project works in LINEAR light — that is the only space in which adding a
 * halo to a sky, or averaging a lens's blur, means anything physical — and a screen expects sRGB,
 * which is that light bent through a curve so that the dark end gets more of the available numbers.
 * three.js applies the curve for you at the moment it draws to the canvas, and NOT when it draws
 * into a render target, which is exactly right: a target is an intermediate, and bending the curve
 * into it would make every later average wrong.
 *
 * What that leaves is this: a pass that renders into a target and then copies it to the canvas with
 * a shader of its own has stepped around the place the curve was going to be applied, and has to
 * apply it itself. Forgetting to is not subtle — a linear value shown as though it were sRGB comes
 * out MUCH too dark, and this project shipped that way for every naked-eye sighting until the
 * depth-of-field pass made it measurable (mean pixel 68 through the pass against 96 without it).
 */
export const SRGB_ENCODE_GLSL = `
vec3 encodeSrgb(vec3 linear) {
  vec3 clamped = max(linear, vec3(0.0));
  vec3 low = clamped * 12.92;
  vec3 high = 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), clamped));
}
`

/**
 * The eye's response, applied once, to the finished picture — see LUMINANCE_GLSL.
 *
 * What the scene draws is LUMINANCE, each pixel's divided by the semi-saturation σ of the eye as it
 * is adapted to this sky (EyeAdaptation.semiSaturation): a surface lit by the Moon, the Moon itself
 * and a street lamp all in one unit, in which light adds up — a halo on a sky, a lamp in a
 * windscreen, a lens's blur, a long exposure — the way photons do. The eye's response
 * R = Lⁿ/(Lⁿ + σⁿ) then needs nothing but that number: R = vⁿ/(vⁿ + 1) for v = L/σ, applied to the
 * pixel's luminance, its colour kept. Before this, every source applied the response to itself and
 * the picture added the results, which is not what light does: a lamp's 8 % reflection in glass
 * came out a grey smudge, where an eye sees it nearly as bright as the lamp.
 *
 * Purkinje's shift is the finish's too (see purkinje): every light in the picture shifts together,
 * the sky, the ground it lights, a lamp.
 */
export const EYE_RESPONSE_GLSL = `
const float EYE_RESPONSE_EXPONENT = ${EyeAdaptation.RESPONSE_EXPONENT.toFixed(4)};
const vec3 SCOTOPIC_TINT = vec3(${EyeAdaptation.SCOTOPIC_TINT.map(value => value.toFixed(4)).join(", ")});
/** The share of the seeing the rods do, and what one relative unit is in cd/m²: see EYE_UNIFORMS. */
uniform float uRodShare;
uniform float uRelativeScale;
/** The observer's own vision (see Perception): a recolouring of linear light, and the share of the
 * picture's contrast kept. Identity and 1 for an observer nothing bends. An eye's only: a film
 * records what is there. */
uniform mat3 uColorVision;
uniform float uContrast;

/** CIE's lightness scale undone: the luminance, 0 to 1, that looks this light (0 to 1) to a viewer. */
float fromLightness(float lightness) {
  float f = (100.0 * lightness + 16.0) / 116.0;
  return f > 6.0 / 29.0 ? f * f * f : 3.0 * (6.0 / 29.0) * (6.0 / 29.0) * (f - 4.0 / 29.0);
}
const float ROD_HALF_LUMINANCE = ${EyeAdaptation.ROD_HALF_LUMINANCE_CD_M2.toFixed(4)};
const float WARMTH_FLOOR = ${EyeAdaptation.WARMTH_FLOOR.toFixed(4)};
const float WARMTH_EXPONENT = ${EyeAdaptation.WARMTH_EXPONENT.toFixed(4)};

/**
 * Purkinje's shift, on the whole picture at once: the luminance the eye goes by moves towards the
 * rods' (scotopic) one, and the colour towards the night's blue grey, by the rods' share. The
 * scotopic luminance of a linear colour is Larson, Rushmeier and Piatko's estimate from its XYZ
 * (1997), which is what a colour without its spectrum allows.
 */
vec3 purkinje(vec3 rgb) {
  if (uRodShare <= 0.0) return rgb;
  vec3 xyz = mat3(0.4124, 0.2126, 0.0193, 0.3576, 0.7152, 0.1192, 0.1805, 0.0722, 0.9505) * rgb;
  float y = xyz.y;
  if (y <= 0.0 || xyz.x <= 0.0) return rgb;
  // Held to four times the photopic, above a clear sky's two and a half: Larson's estimate runs
  // away on a colour as saturated as a display's blue primary (twenty times and more), and a
  // deep-blue glow at night came out a pale, bright blue no one described. Four leaves the night
  // skies where the anchors put them; two and a half darkened them by a quarter.
  float scotopic = clamp(y * (1.33 * (1.0 + (y + xyz.z) / xyz.x) - 1.68), 0.0, 4.0 * y);
  // No more than a light this bright would leave the rods: a lamp, a bright star, the Moon's disc
  // are seen by the cones even by an eye adapted to the dark, and keep their colour.
  // A warm light keeps its colour sooner than a white or a blue: the photochromatic interval (see EyeAdaptation.colourHalfLuminance).
  float luminance = y / max(uRelativeScale, 1e-30);
  float rodHalf = ROD_HALF_LUMINANCE * pow(clamp(xyz.z / y, WARMTH_FLOOR, 1.0), WARMTH_EXPONENT);
  float rods = min(uRodShare, rodHalf / (rodHalf + luminance));
  float seen = mix(y, scotopic, rods);
  vec3 tint = SCOTOPIC_TINT / dot(SCOTOPIC_TINT, vec3(0.2126, 0.7152, 0.0722));
  return mix(rgb / y, tint, rods) * seen;
}

/** What records the picture: 0 an eye, 1 a printed negative, 2 a slide, 3 a sensor, 4 a sensor a phone develops — see
 * RecordingMedium and EYE_UNIFORMS. */
uniform float uMedium;
/** The exposure one relative unit gives the medium, in its middle greys. */
uniform float uMediumExposure;
/** What an eye looking at something far brighter than the scene keeps of its light (see EyeAdaptation.gazeGain): 1 otherwise. */
uniform float uGazeGain;
/** How hard a phone lifts what its exposure left dark (see PhoneDevelopment): 0, a straight line. */
uniform float uPhoneStrength;
/** Where a printed negative's and a slide's curve put a middle grey (0.18) at an exposure of one. */
const float MEDIUM_MID_GREY = 0.18;

/**
 * How light a medium shows an exposure h, in middle greys (see RecordingMedium): a curve of its
 * own and the same whatever the sky, since a film does not adapt. The negative's and the slide's
 * are logistic in the logarithm of the exposure, which is what a film's characteristic curve is —
 * a toe, a straight line, a shoulder — the slide's steeper; the sensor's is straight and then
 * stops: past full it has nothing more to give. A phone's is that line developed by its own processing (see PhoneDevelopment).
 */
float recorded(float h) {
  if (uMedium > 3.5 && uPhoneStrength > 1e-3) return log(1.0 + uPhoneStrength * min(1.0, MEDIUM_MID_GREY * h)) / log(1.0 + uPhoneStrength);
  if (uMedium > 2.5) return min(1.0, MEDIUM_MID_GREY * h);
  float power = pow(h, uMedium > 1.5 ? 1.8 : 1.2);
  return power / (power + (1.0 / MEDIUM_MID_GREY - 1.0));
}

/**
 * \`lamp\` (0 to 1) is how much of the pixel is a lamp (see LampMark): a small light seen for itself, whose colour is what it says. Too bright
 * and too saturated to fit on the screen, a lamp keeps its hue and gives up brightness, where the rest of the picture keeps its brightness and
 * gives up saturation: a red traffic light ten thousand candela a square metre bright is red to an eye (colourfulness grows with luminance), and
 * taken towards white it was a white dot no one would call red.
 */
vec3 respond(vec3 relative, float lamp) {
  // A medium has no rods: no Purkinje shift, its colours are its own.
  vec3 clamped = clamp(relative, vec3(0.0), vec3(60000.0));
  if (uMedium < 0.5) clamped = uColorVision * purkinje(clamped);
  float y = dot(clamped, vec3(0.2126, 0.7152, 0.0722));
  if (y <= 0.0) return vec3(0.0);
  float response;
  if (uMedium > 0.5) {
    response = recorded(y * uMediumExposure);
  } else {
    float power = pow(y * uGazeGain, EYE_RESPONSE_EXPONENT);
    response = power / (power + 1.0);
    // Lower contrast sensitivity: the lightness (0 to 1) squeezed about its middle.
    response = 0.5 + (response - 0.5) * uContrast;
    // The response is how light the observer saw it. Shown as a luminance, the reader's own eye
    // compressed it a second time and every scene came out pastel, a sunlit ground as pale as the
    // sky; shown as the luminance that LOOKS that light (CIE L*), it is seen once. Chosen by the
    // reader over four steeper responses on 2026-09-21, as the one right both by day and by night.
    response = fromLightness(response);
  }
  vec3 shown = clamped / y * response;
  // A colour too saturated for its brightness to fit on the screen — a cloud lit orange by a Sun a
  // few degrees up — is taken towards the grey of its own brightness until its brightest channel
  // fits, rather than clipped channel by channel, which turned orange flat yellow and lost the
  // shading. Brightness is kept, and hue; only saturation gives, as it does for an eye near
  // the top of its range.
  float top = max(shown.r, max(shown.g, shown.b));
  // At the very top the response rounds to one and there is no room left for any colour: white.
  if (top > 1.0) {
    vec3 grey = response >= 0.9999 ? vec3(1.0) : vec3(response) + (shown - vec3(response)) * (1.0 - response) / max(top - response, 1e-6);
    shown = mix(grey, shown / top, clamp(lamp, 0.0, 1.0));
  }
  return shown;
}

vec3 respond(vec3 relative) {
  return respond(relative, 0.0);
}
`

/**
 * What the finish needs beyond the picture: the rods' share of the seeing and what a relative unit
 * is worth, for Purkinje's shift; and whether anything is laid over the picture — with nothing
 * (no photographs, no phenomena, no compass) the overlay layer is neither cleared nor read, which
 * saves resolving a multisampled target a frame. One object, shared by every material that
 * finishes a picture, set by the scene that is about to finish one (see SceneRenderer.renderOnce):
 * the pictures of a page are finished one at a time.
 */
export const EYE_UNIFORMS = {
  uRodShare: { value: 0 }, uRelativeScale: { value: 1 }, uHasOverlay: { value: 1 },
  uMedium: { value: 0 }, uMediumExposure: { value: 1 }, uPhoneStrength: { value: 0 }, uGazeGain: { value: 1 },
  uColorVision: { value: new Matrix3() }, uContrast: { value: 1 },
  uRetina: { value: null as Texture | null }, uRetinaOn: { value: 0 }, uRetinaViewport: { value: new Vector2(1, 1) }
}

/**
 * The finished picture: the scene's luminance through the eye's response, and over it what is laid
 * on the screen rather than seen in the world — the pictures of the place, the observer's own
 * phenomena, the compass — premultiplied, as three leaves anything blended onto a cleared target.
 * Those are laid on AFTER the response because they are already what an eye sees: a phenomenon half
 * faded over a night sky is half faded on the screen, not a half share of a luminance nobody stated.
 */
export const FINISH_GLSL = `
${SRGB_ENCODE_GLSL}
${EYE_RESPONSE_GLSL}
/** Whether anything is laid over the picture at all: see EYE_UNIFORMS. */
uniform float uHasOverlay;
/** The eye's afterimages (see RetinalBleaching): the share of pigment left at each place of the picture (red), which the light is
 * multiplied by, and the positive afterimage's light (green, blue, alpha), added to it, when uRetinaOn says there is any;
 * and the picture's size in pixels, which places them. An eye's only. */
uniform sampler2D uRetina;
uniform float uRetinaOn;
uniform vec2 uRetinaViewport;
vec3 finish(vec3 relative, vec4 overlay, float lamp) {
  if (uRetinaOn > 0.5 && uMedium < 0.5) {
    vec4 retina = texture2D(uRetina, gl_FragCoord.xy / uRetinaViewport);
    relative = relative * retina.r + retina.gba;
  }
  return encodeSrgb(respond(relative, lamp) * (1.0 - overlay.a) + overlay.rgb);
}
vec3 finish(vec3 relative, vec4 overlay) {
  return finish(relative, overlay, 0.0);
}
/**
 * How much of a pixel of the scene's layer is a lamp, from its alpha (see LampMark): all of it from a quarter covered, since a lamp's light
 * outweighs what is behind it by thousands. Taken as the share covered, the rim of a lens a few pixels across was half white.
 */
float lampOf(float alpha) {
  return clamp(4.0 * (1.0 - alpha), 0.0, 1.0);
}
`

/**
 * A picture not yet finished, on its way into a longer exposure: the scene's luminance, and what is
 * laid over it, each as it will be added up — see FINISH_GLSL. Neither is encoded.
 */
export interface UnfinishedFrame {
  scene: import("three").WebGLRenderTarget
  overlay: import("three").WebGLRenderTarget
  /** A single picture, finished as soon as it is drawn, rather than one instant of a longer exposure that adds its layers up: its overlay
   * layer need not be cleared when nothing is laid over it, as the finish then ignores it (see EYE_UNIFORMS.uHasOverlay). */
  single?: boolean
}

/** What a finishing shader is asked for: the finished picture, or one of its two layers alone. */
export const enum FinishMode {
  Finished = 0,
  Scene = 1,
  Overlay = 2
}

/**
 * How a lamp says that a pixel is its own (see respond's `lamp`): it leaves no alpha in the scene's layer, which everything else leaves at one
 * or more (opaque surfaces write one, what is added onto them adds to it, the glass and the clouds blend it back to one). Measured on a day
 * and a night scene: one everywhere by day, one to two at night, never under one.
 */
export class LampMark {
  /** Makes `material` add its light to what is behind it, as a lamp does, and mark the pixels it covers as a lamp's. */
  static apply(material: Material): void {
    material.blending = CustomBlending
    material.blendEquation = AddEquation
    material.blendSrc = SrcAlphaFactor
    material.blendDst = OneFactor
    material.blendSrcAlpha = ZeroFactor
    material.blendDstAlpha = ZeroFactor
  }

  /** Makes an opaque `material` (a lamp's glass, drawn as a solid) mark the pixels it covers as a lamp's, its colour put there as it is. */
  static applyOpaque(material: Material): void {
    material.blending = CustomBlending
    material.blendEquation = AddEquation
    material.blendSrc = OneFactor
    material.blendDst = ZeroFactor
    material.blendSrcAlpha = ZeroFactor
    material.blendDstAlpha = ZeroFactor
  }
}

/**
 * The body of a finishing shader's main() once it has `scene`, `overlay` and `lamp` (see lampOf) in hand — see FinishMode. The scene's
 * layer alone keeps its lamps marked, for the exposure it is on its way into.
 */
export const FINISH_BY_MODE_GLSL = `
  // A picture with nothing laid over it does not even clear its overlay (see EYE_UNIFORMS).
  overlay *= uHasOverlay;
  if (uMode < 0.5) gl_FragColor = vec4(finish(scene, overlay, lamp), 1.0);
  else if (uMode < 1.5) gl_FragColor = vec4(scene, 1.0 - lamp);
  else gl_FragColor = overlay;
`
