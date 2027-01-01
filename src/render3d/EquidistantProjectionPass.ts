import type { CloudPicture } from "./VolumetricClouds.js"
import { DepthBuffer } from "./DepthBuffer.js"
import { LensSharpness } from "./LensSharpness.js"
import { PeripheralVisionPass } from "./PeripheralVisionPass.js"
import {
  Color,
  CubeCamera,
  Matrix3,
  Mesh,
  Quaternion,
  Vector3,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  HalfFloatType,
  LinearFilter,
  NoBlending,
  Texture,
  WebGLCubeRenderTarget,
  WebGLRenderTarget,
  type Camera,
  type PerspectiveCamera,
  type WebGLRenderer
} from "three"
import { FINISH_BY_MODE_GLSL, EYE_UNIFORMS, FINISH_GLSL, FinishMode } from "./colorSpace.js"
import type { UnfinishedFrame } from "./colorSpace.js"
import { PointLayerPass, type PointLayerHost } from "./PointLayerPass.js"
import { PictureMapping, type ResampledKind } from "./PictureMapping.js"

/**
 * Resample a widened perspective source to the angles of the displayed picture. An eye
 * keeps the horizon level at ordinary pitches and fields, a fisheye lens maps radially,
 * and a curved display around its vertical axis (PictureMapping). All share the same
 * source and finish pass. A field too wide for a single source uses the cube below.
 */
export class EquidistantProjectionPass {
  readonly sharpness = new LensSharpness()

  /** Which picture this pass resamples to: an eye, fisheye lens or curved screen. */
  kind: ResampledKind = "equidistant"

  /**
   * Beyond this half-angle a single rectilinear source stops being usable — its corner would need
   * `tan θ` of a direction approaching the horizon, i.e. an unbounded image — and the scene is
   * rendered into a CUBEMAP instead, six faces of a quarter turn each, which holds every direction
   * there is.
   *
   * Before the cube existed a field this wide fell back to the pinhole camera drawn straight to the
   * canvas: the halos test sky, stated at 110° tall, came out through a rectilinear lens nearly two
   * hundred degrees wide, with the compass letters at its edge blown up to three times their size and
   * every angle near the frame's side stretched several times over — exactly the lens this pass
   * exists to take away from an eye.
   */
  static readonly MAX_HALF_ANGLE_DEG = 80
  /**
   * The fewest pixels of the rectilinear source per pixel of the picture, at its centre, under which the cube is drawn instead (see
   * centreDensity). The source has to reach the corners, so it spreads its pixels thinner the wider the field: 0.59 at 60° tall in 16:9,
   * 0.42 at 70°, 0.32 at 75°, where the decor of Chelyabinsk was its render blown up three times, windows and firs in blocks. The cube's
   * front face holds the picture's own density whatever the field, for some 50 % more to draw at 75° (2.5 → 3.7 ms at 780 × 440):
   * from here, above some 65° tall, it is the sharper picture for its cost. The usual 60° keeps its single source.
   */
  static readonly MIN_CENTRE_DENSITY = 0.5
  /** The cube's faces never finer than this, whatever the frame — six of them are drawn per frame. */
  static readonly MAX_CUBE_FACE = 2048

  /**
   * How many samples an edge is drawn from in the offscreen render this resamples.
   *
   * The scene goes into the target below and is resampled out of it. With only one
   * sample per pixel there, the horizon a reader sees would be a
   * staircase, and the resampling can only smear it, never undo it — the steps are already in the
   * bytes being read. Four samples is the usual place to stop: the edge is shaded once whatever
   * the count, so this buys coverage, not shading, and the resolve is one blit per frame.
   */
  static readonly SAMPLES = 4

  private pointLayer?: PointLayerPass

  /** The actual mask material, when point sources have a separate pass. */
  get occluder() { return this.pointLayer?.foreground }
  private cubeTarget?: WebGLCubeRenderTarget
  private cubeCamera?: CubeCamera
  private cubeMaterial?: ShaderMaterial
  private readonly cubeRotation = new Matrix3()

  private readonly target: WebGLRenderTarget
  /** What is laid over the scene rather than seen in it, drawn through the same camera — see FINISH_GLSL. */
  private readonly overlayTarget: WebGLRenderTarget
  private overlayCubeTarget?: WebGLCubeRenderTarget
  private readonly quadScene = new Scene()
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly material: ShaderMaterial
  private width: number
  private height: number

  constructor(width: number, height: number) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    // HALF-FLOAT, not the default byte. Every additive light in this scene — the Sun's dazzle above
    // all — is written in real units where "one" means white and brighter things are simply more
    // than one. A byte target throws that away before the frame is resampled, so a dazzle calibrated
    // to blaze out to two and a half degrees came out blazing to one: it had been flattened to white
    // at the buffer and then blurred back down by the resampling. The clip belongs at the end of the
    // chain, where the canvas is written, and nowhere before it.
    // The resampler reads only colour. Keep multisampled depth for the scene itself.
    this.target = new WebGLRenderTarget(this.width, this.height, { type: HalfFloatType, samples: EquidistantProjectionPass.SAMPLES, resolveDepthBuffer: false })
    this.overlayTarget = new WebGLRenderTarget(this.width, this.height, { type: HalfFloatType, samples: EquidistantProjectionPass.SAMPLES })
    this.material = new ShaderMaterial({
      uniforms: {
        ...EYE_UNIFORMS, ...PeripheralVisionPass.uniforms, ...this.sharpness.uniforms,
        uSource: { value: this.target.texture },
        /** Half of the OUTPUT's vertical field, in radians: the whole mapping's scale, since the
         * image's half-height is exactly this many radians of arc. */
        uHalfFovRad: { value: 0.5236 },
        uAspect: { value: this.width / this.height },
        /** `tan` of half the SOURCE's vertical field — how to project a direction back into the
         * pinhole render this samples from. */
        uSrcTanHalfFovY: { value: 1 },
        /** Projection and zoom transition from PictureMapping.shaderCode. */
        uPictureProjection: { value: 0 },
        uResolution: { value: new Vector2(this.width, this.height) },
        uOverlay: { value: this.overlayTarget.texture },
        /** The point sources drawn at the picture's own pixels (see PointLayerPass), and whether there are any. */
        uPoints: { value: null as Texture | null },
        uPointsOn: { value: 0 },
        /** See FinishMode. */
        uMode: { value: FinishMode.Finished }
      },
      vertexShader: `
        varying vec2 vNdc;
        void main() {
          vNdc = position.xy;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        ${FINISH_GLSL}
        ${PeripheralVisionPass.GLSL}
        ${LensSharpness.GLSL}
        uniform sampler2D uSource;
        uniform sampler2D uOverlay;
        uniform sampler2D uPoints;
        uniform vec2 uResolution;
        uniform float uPointsOn;
        uniform float uHalfFovRad;
        uniform float uAspect;
        uniform float uSrcTanHalfFovY;
        uniform float uPictureProjection;
        uniform float uMode;
        varying vec2 vNdc;
        ${PictureMapping.GLSL}

        void main() {
          // Same angular mapping as directionFor, including the transition to wide fields.
          vec3 dir = pictureDirection(vNdc, uHalfFovRad, uAspect, uPictureProjection);
          // Behind the observer: nothing the source could possibly hold.
          vec3 scene = vec3(0.0);
          vec4 overlay = vec4(0.0);
          float lamp = 0.0;
          vec2 src = dir.xy / (max(-dir.z, 1e-6) * uSrcTanHalfFovY * vec2(uAspect, 1.0));
          // A dashcam has an equidistant image. Map one output pixel back into
          // its rectilinear source before sampling the physical spot.
          vec2 uv = src * 0.5 + 0.5;
          vec2 dx = dFdx(uv), dy = dFdy(uv);
          float sigma = lensSigma(vNdc);
          if (dir.z < -1e-6) {
            if (all(lessThanEqual(abs(src), vec2(1.0)))) {
              vec4 texel = sigma > 0.05 ? lensSample(uSource, uv, dx, dy, sigma) : texture2D(uSource, uv);
              scene = texel.rgb;
              lamp = lampOf(texel.a);
              if (uHasOverlay > 0.5) overlay = sigma > 0.05 ? lensSample(uOverlay, uv, dx, dy, sigma) : texture2D(uOverlay, uv);
            }
          }
          if (uVisualPower > 0.0) peripheralVision(dir, src * 0.5 + 0.5, uSource, uOverlay, scene, overlay);
          // The stars and planets, already at this picture's pixels and already behind whatever hides
          // them: light added to the scene's, before the eye's response is applied to the sum.
          if (uPointsOn > 0.5) {
            vec2 p = vNdc * 0.5 + 0.5;
            scene += sigma > 0.05 ? lensSample(uPoints, p, vec2(1. / uResolution.x, 0.), vec2(0., 1. / uResolution.y), sigma).rgb
                                  : texture2D(uPoints, p).rgb;
          }
          // Finished here because this pass draws to the CANVAS, which three.js would have encoded
          // for itself had the scene gone there directly — see colorSpace.ts. Left as its two layers
          // when the frame is on its way into a longer exposure, which has to add up light.
          ${FINISH_BY_MODE_GLSL}
        }
      `,
      depthTest: false,
      depthWrite: false
    })
    this.quadScene.add(new Mesh(new PlaneGeometry(2, 2), this.material))
  }

  /**
   * Which direction, in camera space, a point of the VISIBLE image stands for — the same mapping
   * the shader does, in JS.
   *
   * Everything that AIMS at the scene rather than drawing it needs this: a raycast against decor
   * (see SceneRenderer.isScreenPointOccluded/decorDistancesAt) is given a point on the image the
   * viewer sees, and three.js's own setFromCamera would interpret it through the pinhole camera —
   * a different direction entirely, quietly testing the wrong part of the scene.
   */
  directionFor(ndcX: number, ndcY: number, fovDeg: number): { x: number; y: number; z: number } | undefined {
    return PictureMapping.direction(this.kind, ndcX, ndcY, ((fovDeg / 2) * Math.PI) / 180, this.width / this.height)
  }

  /**
   * The point of the output image a camera-local direction lands on — directionFor read backwards,
   * for what has to be FOUND on the picture rather than put there (see SceneRenderer.screenPointOf).
   * Undefined for a direction behind the camera, which lands nowhere.
   */
  static ndcFor(direction: { x: number; y: number; z: number }, fovDeg: number, aspect: number, kind: ResampledKind = "equidistant"):
    { ndcX: number; ndcY: number } | undefined {
    return PictureMapping.ndc(kind, direction, ((fovDeg / 2) * Math.PI) / 180, aspect)
  }

  /** The widest angle from the axis the output frame reaches: its corner (see PictureMapping.cornerHalfAngleDeg). */
  static cornerHalfAngleDeg(fovDeg: number, aspect: number, kind: ResampledKind = "equidistant"): number {
    return PictureMapping.cornerHalfAngleDeg(kind, fovDeg, aspect)
  }

  /** Whether a field this wide can be served from one rectilinear source at all. */
  static supports(fovDeg: number, aspect: number, kind: ResampledKind = "equidistant"): boolean {
    return this.cornerHalfAngleDeg(fovDeg, aspect, kind) <= this.MAX_HALF_ANGLE_DEG && this.centreDensity(fovDeg, aspect, kind) >= this.MIN_CENTRE_DENSITY
  }

  /**
   * How many pixels of the rectilinear source stand for one of the picture at its centre: the source's pixels per radian there,
   * `(H/2)/tan(half its field)`, against the picture's, `H/field`, at the same height.
   */
  static centreDensity(fovDeg: number, aspect: number, kind: ResampledKind = "equidistant"): number {
    return PictureMapping.centreHalfHeight(kind, (fovDeg * Math.PI) / 360) / PictureMapping.sourceTanHalfY(kind, fovDeg, aspect)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.target.setSize(this.width, this.height)
    this.overlayTarget.setSize(this.width, this.height)
    this.pointLayer?.resize(this.width, this.height)
    this.material.uniforms.uResolution.value.set(this.width, this.height)
    this.material.uniforms.uAspect.value = this.width / this.height
  }

  /**
   * Renders `scene` through `camera` and resamples the result — finished onto whatever is being
   * drawn to, or, given `into`, left as its two layers there (see UnfinishedFrame).
   *
   * Widens the camera for the offscreen pass and puts it back afterwards, so nothing else in the
   * renderer has to know this happened — but see SceneRenderer.toSourceNdc, which does have to
   * know: a raycast aimed at a point on the VISIBLE image is aimed at a different direction of the
   * widened camera, and would otherwise test the wrong part of the scene.
   *
   * @param overlays Draws what is laid over the scene rather than seen in it (the pictures of the
   *   place, the observer's own phenomena), through the camera given, onto a cleared target of its own.
   */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    fovDeg: number,
    onCameraWidened?: () => void,
    overlays?: (camera: PerspectiveCamera) => void,
    beforeCube?: (cube: boolean) => void,
    afterResample?: () => void,
    into?: UnfinishedFrame,
    points?: PointLayerHost
  ): void {
    const aspect = this.width / this.height
    if (!EquidistantProjectionPass.supports(fovDeg, aspect, this.kind)) {
      beforeCube?.(true)
      this.renderThroughCube(renderer, scene, camera, fovDeg, overlays, afterResample, into)
      beforeCube?.(false)
      return
    }
    this.prepareWideZoom(renderer, fovDeg, aspect)
    this.material.uniforms.uHalfFovRad.value = ((fovDeg / 2) * Math.PI) / 180
    this.material.uniforms.uPictureProjection.value = PictureMapping.shaderCode(this.kind)
    this.material.uniforms.uSrcTanHalfFovY.value = this.sourceTanHalfFovY(fovDeg, aspect)

    const originalFov = camera.fov
    camera.fov = this.sourceFovDeg(fovDeg, aspect)
    camera.updateProjectionMatrix()
    // Anything positioned in screen space has to be positioned for the WIDENED camera, since that
    // is the render this samples from — the Sun's flare overlay above all (see
    // SceneRenderer.updateLensFlarePosition), which would otherwise sit where the narrow frame put
    // it and then be resampled from the wrong direction entirely.
    onCameraWidened?.()
    const originalTarget = renderer.getRenderTarget()
    // The point sources (stars, planets, satellites) are not drawn into this render: it carries
    // fewer pixels per radian than the picture, and a point magnified is a block. They are drawn
    // into the picture's own pixels below, from the same camera.
    if (points) this.pointLayer ??= new PointLayerPass(this.width, this.height)
    const taken = points ? this.pointLayer!.take(points) : false
    const drawnApart = taken && this.pointLayer!.inView(camera)
    const finishCapture = drawnApart ? this.pointLayer!.captureOpaqueBeforeTransparency(renderer, scene, camera, this.target, points!) : undefined
    renderer.setRenderTarget(this.target)
    try {
      if (points && !scene.overrideMaterial) {
        for (const cloud of points.clouds()) {
          const picture: CloudPicture | undefined = cloud.userData.cloudPicture
          if (!picture) continue
          camera.updateMatrixWorld()
          picture.prepare(renderer, camera)
        }
      }
      renderer.render(scene, camera)
    } finally { finishCapture?.() }
    // What is laid over the picture — the observer's own phenomena, depth-tested against the decor
    // alone (see SceneRenderer.renderPhenomenaPass) — onto a target of its own, through the same
    // widened camera, so that it is resampled the same way and finished over the eye's response.
    if (overlays) {
      EquidistantProjectionPass.drawTransparent(renderer, this.overlayTarget, () => overlays(camera))
    }
    if (taken) this.pointLayer!.restore()
    if (drawnApart) {
      this.pointLayer!.draw(renderer, scene, camera, points!, (fovDeg / 2) * Math.PI / 180, this.sourceTanHalfFovY(fovDeg, aspect), this.kind)
    }
    this.material.uniforms.uPoints.value = this.pointLayer?.target.texture ?? null
    this.material.uniforms.uPointsOn.value = drawnApart ? 1 : 0
    renderer.setRenderTarget(originalTarget)
    camera.fov = originalFov
    camera.updateProjectionMatrix()

    this.resample(renderer, this.quadScene.children[0] as Mesh, this.material, originalTarget, into)
  }

  /** Draws `material` onto the destination: finished, or into the two layers of `into`. */
  private resample(renderer: WebGLRenderer, quad: Mesh, material: ShaderMaterial, destination: WebGLRenderTarget | null, into?: UnfinishedFrame): void {
    const previous = quad.material
    quad.material = material
    if (into) {
      material.uniforms.uMode.value = FinishMode.Scene
      renderer.setRenderTarget(into.scene)
      renderer.render(this.quadScene, this.quadCamera as Camera)
      // A single picture with nothing laid over it ignores its overlay layer (see UnfinishedFrame.single): not resampled for nothing.
      if (!into.single || EYE_UNIFORMS.uHasOverlay.value > 0) {
        material.uniforms.uMode.value = FinishMode.Overlay
        renderer.setRenderTarget(into.overlay)
        renderer.render(this.quadScene, this.quadCamera as Camera)
      }
      renderer.setRenderTarget(destination)
    } else {
      material.uniforms.uMode.value = FinishMode.Finished
      renderer.setRenderTarget(destination)
      renderer.render(this.quadScene, this.quadCamera as Camera)
    }
    quad.material = previous
  }

  /**
   * Clears a target to nothing at all — no colour, no coverage, no depth — for an overlay to be
   * drawn onto.
   *
   * Three resolves the multisampled target on every render. Only draw an
   * empty scene if the overlay did not render at all (e.g. fully outside
   * the view), or the texture would still hold the previous picture.
   * The callback draws exclusively into this target. */
  static drawTransparent(renderer: WebGLRenderer, target: WebGLRenderTarget, draw?: () => void, face?: number): void {
    this.beginTransparent(renderer, target, face)
    const frame = renderer.info.render.frame
    draw?.()
    if (target.samples > 0 && frame === renderer.info.render.frame) {
      const autoClear = renderer.autoClear
      renderer.autoClear = false
      renderer.render(EquidistantProjectionPass.nothing, EquidistantProjectionPass.nothingCamera)
      renderer.autoClear = autoClear
    }
  }

  static clearTransparent(renderer: WebGLRenderer, target: WebGLRenderTarget, face?: number): void {
    this.drawTransparent(renderer, target, undefined, face)
  }

  /** For a pass guaranteed to call render immediately afterwards, which resolves all samples. */
  static beginTransparent(renderer: WebGLRenderer, target: WebGLRenderTarget, face?: number): void {
    const colour = renderer.getClearColor(EquidistantProjectionPass.clearScratch)
    const alpha = renderer.getClearAlpha()
    renderer.setRenderTarget(target, face)
    renderer.setClearColor(0x000000, 0)
    renderer.clear(true, true, true)
    renderer.setClearColor(colour, alpha)
  }

  private static readonly nothing = new Scene()
  private static readonly nothingCamera = new OrthographicCamera()

  private static readonly clearScratch = new Color()

  /**
   * The same picture for a field too wide for one pinhole: the scene drawn onto the six faces of a
   * cube around the eye, then read back along the direction each output pixel stands for — and the
   * overlays onto six faces of their own, read back the same way.
   *
   * Faces sized so a face pixel covers about the angle an output pixel does. The shadow maps are
   * drawn once, for the first face: the lights did not move between faces.
   */
  private renderThroughCube(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    fovDeg: number,
    overlays?: (camera: PerspectiveCamera) => void,
    afterResample?: () => void,
    into?: UnfinishedFrame
  ): void {
    const fovRad = (fovDeg * Math.PI) / 180
    // Round up so zooming does not reallocate every face at every frame.
    // Keep at least the requested sampling density, including between steps.
    const face = Math.min(
      EquidistantProjectionPass.MAX_CUBE_FACE,
      renderer.capabilities.maxCubemapSize,
      Math.max(256, 64 * Math.ceil(this.height * 90 / (64 * fovDeg)))
    )
    const options = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }
    if (!this.cubeTarget || !this.cubeCamera || !this.cubeMaterial || !this.overlayCubeTarget) {
      this.cubeTarget = new WebGLCubeRenderTarget(face, { ...options, depthBuffer: false })
      this.overlayCubeTarget = new WebGLCubeRenderTarget(overlays ? face : 1, options)
      this.cubeCamera = new CubeCamera(camera.near, camera.far, this.cubeTarget)
      this.cubeMaterial ??= this.buildCubeMaterial()
      this.cubeMaterial.uniforms.uCube.value = this.cubeTarget.texture
      this.cubeMaterial.uniforms.uOverlayCube.value = this.overlayCubeTarget.texture
    } else if (this.cubeTarget.width !== face) {
      this.cubeTarget.setSize(face, face)
    }
    if (overlays && this.overlayCubeTarget.width !== face) this.overlayCubeTarget.setSize(face, face)
    // Each face drawn through a multisampled target of its own and copied in: a cube's faces cannot be multisampled, and drawn straight
    // into them the picture of every field over some 65° had no antialiasing at all. Far country seen from the air, its ridges and the
    // haze between them far finer than a pixel, came out in speckles under the horizon.
    if (!this.faceTarget) this.faceTarget = new WebGLRenderTarget(face, face, { type: HalfFloatType, samples: EquidistantProjectionPass.SAMPLES, resolveDepthBuffer: false, storeMultisampledDepthBuffer: false })
    else if (this.faceTarget.width !== face) this.faceTarget.setSize(face, face)
    const cube = this.cubeCamera
    camera.updateMatrixWorld()
    cube.position.setFromMatrixPosition(camera.matrixWorld)
    // Turned with the eye rather than squared on the world's axes. Squared, a picture looking up and
    // to one side fell across five or six faces, each drawn nearly whole — the rainbow test sky at an
    // 85° field paid five times the GPU of its 60° one. Turned, the front face holds the whole
    // picture up to a 90° field and its sides need only the two lateral faces, in bands (see
    // faceRegions); the rest are not drawn at all.
    const rotation = camera.getWorldQuaternion(this.quaternionScratch)
    cube.quaternion.copy(rotation)
    cube.updateMatrixWorld()
    if (cube.coordinateSystem !== renderer.coordinateSystem) {
      cube.coordinateSystem = renderer.coordinateSystem
      cube.updateCoordinateSystem()
    }
    const originalTarget = renderer.getRenderTarget()
    const shadows = renderer.shadowMap.autoUpdate
    renderer.initRenderTarget(this.cubeTarget)
    const faceCameras = cube.children as PerspectiveCamera[]
    for (const faceCamera of faceCameras) DepthBuffer.camera(faceCamera, renderer.capabilities.reversedDepthBuffer)
    const regions = EquidistantProjectionPass.faceRegions(faceCameras, rotation, fovDeg, this.width / this.height, face, this.kind)
    faceCameras.forEach((faceCamera, index) => {
      // A face no pixel of the picture looks into — behind the eye, for any field under 135° from
      // the axis to the corner — is left as it was: nothing samples it.
      const region = regions[index]
      if (!region) return
      if (faceCamera.near !== camera.near || faceCamera.far !== camera.far) {
        faceCamera.near = camera.near
        faceCamera.far = camera.far
        faceCamera.updateProjectionMatrix()
      }
      // And of a face it does look into, only the part it samples is drawn. The side faces of an
      // 85° field are each needed over a band, the top and bottom ones only near the picture's
      // corners — drawing all five whole cost three times the pixels of the picture itself, every one
      // of them paying for the clouds, and the rainbow test sky dropped from 120 frames a second to
      // 50 for as long as its field was that wide.
      for (const target of [this.cubeTarget!, this.overlayCubeTarget!]) {
        target.scissor.set(region.x, region.y, region.width, region.height)
        target.scissorTest = true
      }
      this.faceTarget!.scissor.set(region.x, region.y, region.width, region.height)
      this.faceTarget!.scissorTest = true
      renderer.setRenderTarget(this.faceTarget!)
      this.drawFace(renderer, scene, faceCamera, index)
      if (overlays) {
        EquidistantProjectionPass.clearTransparent(renderer, this.overlayCubeTarget!, index)
        overlays(faceCamera)
      }
      renderer.shadowMap.autoUpdate = false
    })
    this.cubeTarget.scissorTest = false
    this.overlayCubeTarget!.scissorTest = false
    renderer.shadowMap.autoUpdate = shadows

    const uniforms = this.cubeMaterial.uniforms
    uniforms.uHalfFovRad.value = fovRad / 2
    uniforms.uAspect.value = this.width / this.height
    uniforms.uPictureProjection.value = PictureMapping.shaderCode(this.kind)
    // The cube already looks where the camera does: its own directions are the picture's.
    uniforms.uCameraRotation.value.identity()
    const quad = this.quadScene.children[0] as Mesh
    // Resampled into the targets first, not onto the canvas: what belongs on the FINISHED picture
    // rather than in the scene — the Sun's own dazzle, a screen-wide quad that cannot be drawn on six
    // faces — is added to the scene's there, as light, and the picture then finished once.
    const picture = this.cubePicture()
    this.resample(renderer, quad, this.cubeMaterial, originalTarget, picture)
    renderer.setRenderTarget(picture.scene)
    afterResample?.()
    this.resample(renderer, quad, this.copyMaterial(), originalTarget, into)
  }

  // Geometry has already been antialiased on each face. Resampling and the
  // additive dazzle cover the entire screen, with no depth or edges to resolve.
  private picture?: UnfinishedFrame

  private cubePicture(): UnfinishedFrame {
    if (!this.picture) {
      const layer = () => new WebGLRenderTarget(this.width, this.height, { type: HalfFloatType, depthBuffer: false })
      this.picture = { scene: layer(), overlay: layer(), single: true }
    }
    this.picture.scene.setSize(this.width, this.height)
    this.picture.overlay.setSize(this.width, this.height)
    return this.picture
  }

  private copy?: ShaderMaterial
  /** Where a face of the cube is drawn, multisampled, before it is copied into it (see renderCube). */
  private faceTarget?: WebGLRenderTarget
  private faceCopy?: ShaderMaterial

  /** Three resolves the multisampled 2D image with a colour blit. A face of the
   * same size and format can receive that blit directly. Only borrow the resolve
   * destination during this draw, never the framebuffer Three draws geometry into.
   * Keep the textured copy for implicit resolves and other framebuffer layouts. */
  private drawFace(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, index: number): void {
    const source = renderer.properties.get(this.faceTarget!) as {
      __webglMultisampledFramebuffer?: WebGLFramebuffer
      __webglFramebuffer?: WebGLFramebuffer
    }
    const cube = renderer.properties.get(this.cubeTarget!) as { __webglFramebuffer?: WebGLFramebuffer[] }
    const destination = cube.__webglFramebuffer?.[index]
    const saved = source.__webglFramebuffer
    if (!source.__webglMultisampledFramebuffer || !saved || !destination || Array.isArray(saved) || Array.isArray(destination)) {
      renderer.render(scene, camera)
      this.copyFace(renderer, index)
      return
    }
    source.__webglFramebuffer = destination
    try {
      renderer.render(scene, camera)
    } finally {
      source.__webglFramebuffer = saved
    }
  }

  private faceCopyMaterial(): ShaderMaterial {
    this.faceCopy ??= new ShaderMaterial({
      uniforms: { uSource: { value: null as Texture | null } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = position.xy * 0.5 + 0.5;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform sampler2D uSource;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(uSource, vUv);
        }
      `,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false
    })
    return this.faceCopy
  }

  private copyFace(renderer: WebGLRenderer, index: number): void {
    const copy = this.faceCopyMaterial()
    copy.uniforms.uSource.value = this.faceTarget!.texture
    const quad = this.quadScene.children[0] as Mesh
    const material = quad.material
    quad.material = copy
    renderer.setRenderTarget(this.cubeTarget!, index)
    const autoClear = renderer.autoClear
    renderer.autoClear = false
    renderer.render(this.quadScene, this.quadCamera)
    renderer.autoClear = autoClear
    quad.material = material
  }

  /** Copies the two targets to wherever is being drawn: finished for the canvas, or as they are. */
  private copyMaterial(): ShaderMaterial {
    const picture = this.cubePicture()
    this.copy ??= new ShaderMaterial({
      uniforms: {
        ...EYE_UNIFORMS, ...PeripheralVisionPass.uniforms, ...this.sharpness.uniforms, uSource: { value: picture.scene.texture }, uOverlay: { value: picture.overlay.texture }, uMode: { value: FinishMode.Finished } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = position.xy * 0.5 + 0.5;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        ${FINISH_GLSL}
        ${PeripheralVisionPass.GLSL}
        ${LensSharpness.GLSL}
        ${PeripheralVisionPass.DIRECTION}
        uniform sampler2D uSource;
        uniform sampler2D uOverlay;
        uniform float uMode;
        varying vec2 vUv;
        void main() {
          float sigma = lensSigma(2.0 * vUv - 1.0);
          vec2 dx = dFdx(vUv), dy = dFdy(vUv);
          vec4 texel = sigma > 0.05 ? lensSample(uSource, vUv, dx, dy, sigma) : texture2D(uSource, vUv);
          vec3 scene = texel.rgb;
          float lamp = lampOf(texel.a);
          vec4 overlay = sigma > 0.05 && uHasOverlay > 0.5 ? lensSample(uOverlay, vUv, dx, dy, sigma) : texture2D(uOverlay, vUv);
          if (uVisualPower > 0.0) peripheralVision(visualRay(vUv), vUv, uSource, uOverlay, scene, overlay);
          ${FINISH_BY_MODE_GLSL}
        }
      `,
      depthTest: false,
      depthWrite: false
    })
    return this.copy
  }

  private lastField?: number

  /** Start linking the wide shaders while a widening view still fits a single
   * source. No cube textures are allocated until a frame actually needs them. */
  private prepareWideZoom(renderer: WebGLRenderer, field: number, aspect: number): void {
    const previous = this.lastField
    this.lastField = field
    if (this.cubeMaterial || previous === undefined || field <= previous ||
      EquidistantProjectionPass.supports(field + 5, aspect, this.kind) ||
      !renderer.extensions.has("KHR_parallel_shader_compile")) return
    this.cubeMaterial = this.buildCubeMaterial()
    const quad = this.quadScene.children[0] as Mesh
    const saved = quad.material, target = renderer.getRenderTarget()
    try {
      for (const material of [this.copyMaterial(), this.cubeMaterial, this.faceCopyMaterial()]) {
        quad.material = material
        if (material !== this.copy) renderer.setRenderTarget(this.target)
        renderer.compile(this.quadScene, this.quadCamera)
      }
    } finally {
      quad.material = saved
      renderer.setRenderTarget(target)
    }
  }

  private readonly quaternionScratch = new Quaternion()

  /** Samples across the picture, per side, from which the part of each face it looks into is found. */
  static readonly REGION_SAMPLES = 32

  /**
   * The part of each cube face the picture samples, in the face's own pixels (origin bottom left,
   * as a scissor wants it) — undefined for a face it does not look into at all.
   *
   * Found by sending a grid of the picture's own directions (directionFor's mapping, turned by the
   * camera) through each face camera: whichever face a direction lands on grows by that point. Two
   * neighbouring samples can leave a sliver of the footprint between them, or between the last of
   * them and the face's edge, so each region is widened by the largest step seen between neighbours
   * on that face, plus a texel for the bilinear filter.
   */
  static faceRegions(
    faceCameras: PerspectiveCamera[],
    rotation: Quaternion,
    fovDeg: number,
    aspect: number,
    faceSize: number,
    kind: ResampledKind = "equidistant"
  ): ({ x: number; y: number; width: number; height: number } | undefined)[] {
    const inverses = faceCameras.map(faceCamera => {
      faceCamera.updateMatrixWorld()
      return faceCamera.matrixWorldInverse
    })
    const n = EquidistantProjectionPass.REGION_SAMPLES
    const halfFovRad = ((fovDeg / 2) * Math.PI) / 180
    const direction = EquidistantProjectionPass.faceScratch
    const hits: ({ face: number; x: number; y: number } | undefined)[] = []
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        const seen = PictureMapping.direction(kind, -1 + (2 * i) / n, -1 + (2 * j) / n, halfFovRad, aspect)
        if (!seen) {
          hits.push(undefined)
          continue
        }
        direction.set(seen.x, seen.y, seen.z).applyQuaternion(rotation)
        let hit: { face: number; x: number; y: number } | undefined
        for (let face = 0; face < inverses.length && !hit; face++) {
          const local = EquidistantProjectionPass.localScratch.copy(direction).transformDirection(inverses[face])
          if (local.z >= 0) continue
          // Through the face camera's own projection rather than an assumed one: three gives its cube
          // cameras a NEGATIVE field (-90°), which turns every face's picture upside down and left to
          // right — assuming +90° put each band on the wrong side of its face.
          const ndc = local.applyMatrix4(faceCameras[face].projectionMatrix)
          if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) hit = { face, x: ((ndc.x + 1) / 2) * faceSize, y: ((ndc.y + 1) / 2) * faceSize }
        }
        hits.push(hit)
      }
    }
    const bounds = faceCameras.map(() => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity, step: 0 }))
    const neighbour = (a: typeof hits[number], b: typeof hits[number]) => {
      if (a && b && a.face === b.face) bounds[a.face].step = Math.max(bounds[a.face].step, Math.abs(a.x - b.x), Math.abs(a.y - b.y))
    }
    hits.forEach((hit, index) => {
      if (!hit) return
      const bound = bounds[hit.face]
      bound.minX = Math.min(bound.minX, hit.x)
      bound.minY = Math.min(bound.minY, hit.y)
      bound.maxX = Math.max(bound.maxX, hit.x)
      bound.maxY = Math.max(bound.maxY, hit.y)
      if (index % (n + 1) < n) neighbour(hit, hits[index + 1])
      if (index + n + 1 < hits.length) neighbour(hit, hits[index + n + 1])
    })
    const forward = EquidistantProjectionPass.forwardScratch.set(0, 0, -1).applyQuaternion(rotation)
    const reach = EquidistantProjectionPass.cornerHalfAngleDeg(fovDeg, aspect, kind)
    return bounds.map((bound, face) => {
      // Isolated grid hits at the two corners of a face give no neighbouring
      // pair to measure a margin from. Trace the boundary just as for a
      // sliver missed by the grid, retaining any hits we already have.
      if (bound.step === 0) {
        if (bound.minX > bound.maxX && !EquidistantProjectionPass.faceSeen(faceCameras[face], forward, reach)) return undefined
        if (typeof kind !== "object" || reach > 115) return { x: 0, y: 0, width: faceSize, height: faceSize }
        // A face entered between samples must cross the picture boundary. Trace
        // it more finely, retaining a band on both sides of each cube seam.
        const steps = 4 * n
        const pad = 0.06
        for (let i = 0; i <= steps; i++) {
          const t = 2 * i / steps - 1
          for (let side = 0; side < 4; side++) {
            const fixed = side % 2 ? 1 : -1
            const ray = PictureMapping.direction(kind, side < 2 ? t : fixed, side < 2 ? fixed : t, halfFovRad, aspect)!
            const local = direction.set(ray.x, ray.y, ray.z).applyQuaternion(rotation).transformDirection(inverses[face])
            if (local.z >= 0) continue
            const ndc = local.applyMatrix4(faceCameras[face].projectionMatrix)
            if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) > 1 + pad) continue
            const x = (1 + ndc.x) * faceSize / 2, y = (1 + ndc.y) * faceSize / 2
            bound.minX = Math.min(bound.minX, x)
            bound.minY = Math.min(bound.minY, y)
            bound.maxX = Math.max(bound.maxX, x)
            bound.maxY = Math.max(bound.maxY, y)
          }
        }
        if (bound.minX > bound.maxX) return undefined
        bound.step = faceSize * pad
      }
      const margin = bound.step + 2
      const x = Math.max(0, Math.floor(bound.minX - margin))
      const y = Math.max(0, Math.floor(bound.minY - margin))
      const right = Math.min(faceSize, Math.ceil(bound.maxX + margin))
      const top = Math.min(faceSize, Math.ceil(bound.maxY + margin))
      return { x, y, width: right - x, height: top - y }
    })
  }

  /**
   * Whether any direction of a cube face lies within `reachDeg` of `forward`. The face camera looks
   * down its own -Z through a square of half-angle 45°; the directions nearest the axis are among its
   * centre, edges and corners, sampled on a 5 × 5 grid, with a few degrees' margin for what falls
   * between the samples.
   */
  static faceSeen(faceCamera: PerspectiveCamera, forward: Vector3, reachDeg: number): boolean {
    faceCamera.updateMatrixWorld()
    const cosReach = Math.cos((Math.min(reachDeg + 5, 180) * Math.PI) / 180)
    const direction = EquidistantProjectionPass.faceScratch
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 4; j++) {
        direction.set(-1 + i / 2, -1 + j / 2, -1).normalize().transformDirection(faceCamera.matrixWorld)
        if (direction.dot(forward) >= cosReach) return true
      }
    }
    return false
  }

  private static readonly faceScratch = new Vector3()
  private static readonly localScratch = new Vector3()
  private static readonly forwardScratch = new Vector3()

  private buildCubeMaterial(): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: {
        ...EYE_UNIFORMS,
        uCube: { value: null },
        uOverlayCube: { value: null },
        uHalfFovRad: { value: 0.5236 },
        uAspect: { value: 1 },
        uPictureProjection: { value: 0 },
        uCameraRotation: { value: this.cubeRotation },
        uMode: { value: FinishMode.Finished }
      },
      vertexShader: `
        varying vec2 vNdc;
        void main() {
          vNdc = position.xy;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        ${FINISH_GLSL}
        uniform samplerCube uCube;
        uniform samplerCube uOverlayCube;
        uniform float uHalfFovRad;
        uniform float uAspect;
        uniform mat3 uCameraRotation;
        uniform float uPictureProjection;
        uniform float uMode;
        varying vec2 vNdc;
        ${PictureMapping.GLSL}

        void main() {
          // The same mapping as the rectilinear source's, and here it may run past a quarter turn:
          // a cube holds what is beside and behind the eye too.
          vec3 dir = pictureDirection(vNdc, uHalfFovRad, uAspect, uPictureProjection);
          vec3 scene = vec3(0.0);
          vec4 overlay = vec4(0.0);
          float lamp = 0.0;
          if (dot(dir, dir) > 0.0) {
            vec4 texel = textureCube(uCube, uCameraRotation * dir);
            scene = texel.rgb;
            lamp = lampOf(texel.a);
            if (uHasOverlay > 0.5) overlay = textureCube(uOverlayCube, uCameraRotation * dir);
          }
          ${FINISH_BY_MODE_GLSL}
        }
      `,
      depthTest: false,
      depthWrite: false
    })
  }

  /** The vertical field the offscreen render needs so its own corner reaches the output's — the
   * source has to CONTAIN every direction the output asks for, or the frame's corners come back
   * black. */
  sourceFovDeg(fovDeg: number, aspect: number): number {
    return (Math.atan(this.sourceTanHalfFovY(fovDeg, aspect)) * 360) / Math.PI
  }

  private sourceTanHalfFovY(fovDeg: number, aspect: number): number {
    return PictureMapping.sourceTanHalfY(this.kind, fovDeg, aspect)
  }

  dispose(): void {
    this.target.dispose()
    this.overlayTarget.dispose()
    this.pointLayer?.dispose()
    this.material.dispose()
    this.cubeTarget?.dispose()
    this.overlayCubeTarget?.dispose()
    this.cubeMaterial?.dispose()
    this.copy?.dispose()
    this.picture?.scene.dispose()
    this.picture?.overlay.dispose()
    this.faceTarget?.dispose()
    this.faceCopy?.dispose()
    this.quadScene.clear()
  }
}
