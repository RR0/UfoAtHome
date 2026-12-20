import { Quaternion, Vector3, type PerspectiveCamera } from "three"
import { Instruments, type Instrument, type ProjectionKind } from "../engine/instrument/Instrument.js"
import { PictureMapping } from "./PictureMapping.js"
import { PointSources } from "./PointSources.js"

/**
 * Spatial resolution around the witness's fixation. Part of the existing final draw, including
 * the reported shapes. No extra frame, render target, readback or change to the recording.
 * A display approximation, not an individual threshold or a simulation of crowding.
 */
export class PeripheralVisionPass {
  /** Apparent degrees per degree of sky. Even a camera without a known lens records an image, not a retina. */
  static power(instrument: Instrument, fieldDeg: number): number {
    if (instrument.category === "eye") return 1
    const aid = instrument.visualAid
    if (!aid) return 0
    const focal = Instruments.focalLengthMmFor(instrument, fieldDeg) ?? instrument.frame?.focalLengthMm
    return aid.magnification ?? (focal && aid.eyepieceFocalMm ? focal / aid.eyepieceFocalMm : 1)
  }

  /** The original aim in world axes, before a reader's offset. Roll changes the picture axes but not this ray. */
  static gaze(camera: PerspectiveCamera, aim: { headingDeg?: number, pitchDeg: number } | undefined, out: Vector3): Vector3 {
    if (!aim) return camera.getWorldDirection(out)
    const pitch = aim.pitchDeg * Math.PI / 180
    const yaw = aim.headingDeg === undefined ? -camera.rotation.y : aim.headingDeg * Math.PI / 180
    return out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
  }

  // Shared like EYE_UNIFORMS. A draw sets these before any widening of the camera or turn to a cube face.
  static readonly uniforms = {
    uGaze: { value: new Vector3() },
    uVisualPower: { value: 0 },
    uVisualField: { value: 0 },
    uVisualProjection: { value: 0 },
    uVisualAspect: { value: 1 }
  }
  private static readonly worldGaze = new Vector3()
  private static readonly inverse = new Quaternion()

  static begin(camera: PerspectiveCamera, projection: ProjectionKind | { pitchRad: number }, power: number,
               aim: { headingDeg?: number, pitchDeg: number } | undefined, rods: number): void {
    const gaze = this.gaze(camera, aim, this.worldGaze)
    this.uniforms.uGaze.value.copy(gaze).applyQuaternion(this.inverse.copy(camera.quaternion).invert())
    this.uniforms.uVisualField.value = camera.fov * Math.PI / 360
    this.uniforms.uVisualProjection.value = projection === "rectilinear" ? -1 : PictureMapping.shaderCode(projection)
    this.uniforms.uVisualAspect.value = camera.aspect
    this.uniforms.uVisualPower.value = power
    PointSources.setFixation(gaze, power, rods)
  }

  static end(): void {
    PointSources.setFixation()
    this.uniforms.uVisualPower.value = 0
  }

  /** For pictures already in their final projection. The single-source resampler has the ray already. */
  static readonly DIRECTION = `
    ${PictureMapping.GLSL}
    vec3 visualRay(vec2 uv) {
      vec2 ndc = uv * 2.0 - 1.0;
      return uVisualProjection < 0.0
        ? normalize(vec3(ndc * vec2(uVisualAspect, 1.0) * tan(uVisualField), -1.0))
        : pictureDirection(ndc, uVisualField, uVisualAspect, uVisualProjection);
    }
  `

  static readonly GLSL = `
    uniform vec3 uGaze;
    uniform float uVisualPower;
    uniform float uVisualField;
    uniform float uVisualProjection;
    uniform float uVisualAspect;

    // A sample and its three quarter turns. Balanced about fixation, with no jitter between frames.
    vec4 ring4(sampler2D layer, vec2 uv, vec2 dx, vec2 dy, vec2 p) {
      vec2 a = p.x * dx + p.y * dy;
      vec2 b = p.y * dx - p.x * dy;
      return 0.25 * (texture2D(layer, uv + a) + texture2D(layer, uv - a)
                   + texture2D(layer, uv + b) + texture2D(layer, uv - b));
    }

    // Four rings fitted to the transfer of a Gaussian (sigma 0.38 resolution elements).
    // Staggering their angles avoids a regular sampling grid resolving stripes again at a finer pitch.
    vec4 inner4x2(sampler2D layer, vec2 uv, vec2 dx, vec2 dy) {
      return 0.5 * (ring4(layer, uv, dx, dy, vec2(0.141, -0.113))
                  + ring4(layer, uv, dx, dy, vec2(0.378, -0.013)));
    }
    vec4 outer4x2(sampler2D layer, vec2 uv, vec2 dx, vec2 dy) {
      return 0.5 * (ring4(layer, uv, dx, dy, vec2(0.407, 0.319))
                  + ring4(layer, uv, dx, dy, vec2(0.191, 0.656)));
    }

    void peripheralVision(vec3 ray, vec2 uv, sampler2D source, sampler2D shapes, inout vec3 scene, inout vec4 overlay) {
      // One arcminute at fixation, doubling at two degrees of eccentricity (E2, upper end for
      // resolution, https://pubmed.ncbi.nlm.nih.gov/8729566/). One resolution element sets the
      // width of the kernel, not just how strongly a fixed blur is mixed into the picture.
      float angle = degrees(acos(clamp(dot(ray, uGaze), -1.0, 1.0))) * uVisualPower;
      vec2 pixel = degrees(vec2(length(dFdx(ray)), length(dFdy(ray)))) * uVisualPower;
      vec2 cell = (1.0 + angle * 0.5) / max(60.0 * pixel, vec2(1e-6));
      // Subtract the pixel footprint in quadrature. Convert each axis back to the source
      // before sampling: its projection may stretch the edges of the picture unequally.
      vec2 width = sqrt(max(cell * cell - 1.0, vec2(0.0)));
      vec2 dx = dFdx(uv) * width.x;
      vec2 dy = dFdy(uv) * width.y;
      if (angle <= 1.0 || max(cell.x, cell.y) <= 1.0 || dot(ray, ray) < 0.5) return;
      float onset = smoothstep(1.0, 4.0, angle);
      vec3 inner = inner4x2(source, uv, dx, dy).rgb;
      vec3 outer = outer4x2(source, uv, dx, dy).rgb;
      vec3 local = mix(inner, outer, 0.5);
      // A wider weighting for fine colour differences, preserving the luminance of the local mean.
      vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float y = dot(scene, luma);
      float nearby = dot(local, luma);
      vec3 colour = mix(inner, outer, 0.65);
      vec3 filtered = colour * (nearby / max(dot(colour, luma), 1e-8));
      // Avoid spreading stars into their dark surround, without sharpening daylight edges.
      float isolated = smoothstep(0.0, 0.08, abs(y - nearby) / max(max(y, nearby), 1e-6));
      float weight = (1.0 - isolated * uRodShare) * (1.0 - smoothstep(8.0, 32.0, max(y, nearby)));
      scene = mix(scene, filtered, onset * weight);
      if (uHasOverlay > 0.5) {
        vec4 average = 0.5 * (inner4x2(shapes, uv, dx, dy) + outer4x2(shapes, uv, dx, dy));
        // Keep premultiplied colour and coverage together, including at transparent edges.
        float highlight = smoothstep(0.2, 0.6, dot(overlay.rgb - average.rgb, luma));
        overlay = mix(overlay, average, onset * (1.0 - highlight));
      }
    }
  `
}
