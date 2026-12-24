import {BufferAttribute, BufferGeometry, OrthographicCamera, Points, RawShaderMaterial, Scene,
  GLSL3, WebGLRenderTarget, type Texture, type WebGLRenderer} from "three"
import {FINITE_FLOAT_GLSL} from "./FiniteFloat.js"

export type UniformTransmissionState = "uniform" | "varying" | "pending"

/** Prove that the complete transmission texture and its outside-map fade equal
 * the native uniform weight. Then (T - weight) dC is identically zero for any
 * source/path: retain the untouched native material program, not a false branch
 * in a different program. The caller must supply a texel-content revision.
 *
 * An occlusion query tests every texel. No pixel readback, fence wait, or history
 * guess: until a matching query is ready the answer is pending. A conservative
 * false positive only loses the uniform fast path. NaNs/infinities never pass.
 */
export class AerialUniformTransmission {
  private readonly target = new WebGLRenderTarget(1, 1, {depthBuffer: false})
  private readonly geometry = new BufferGeometry()
  private readonly material = new RawShaderMaterial({
    glslVersion: GLSL3, depthTest: false, depthWrite: false, colorWrite: false,
    uniforms: {transmission: {value: null}, weight: {value: 0}},
    vertexShader: `precision highp float;precision highp int;
      uniform highp sampler2D transmission;uniform float weight;
      ${FINITE_FLOAT_GLSL}
      void main(){
        int width=textureSize(transmission,0).x;
        float t=texelFetch(transmission,ivec2(gl_VertexID%width,gl_VertexID/width),0).r;
        bool same=aerialFiniteFloat(t)&&t==weight;
        gl_Position=vec4(same?2.:0.,0.,0.,1.);gl_PointSize=1.;
      }`,
    fragmentShader: "precision highp float;out vec4 value;void main(){value=vec4(1.);}",
  })
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private entry?: {texture: Texture, revision: number, weight: number, query?: WebGLQuery,
    state: UniformTransmissionState}
  private vertices = 0
  private disposed = false
  private readonly invalidate = () => { this.entry = undefined }

  constructor(private readonly renderer: WebGLRenderer) {
    const points = new Points(this.geometry, this.material)
    points.frustumCulled = false
    this.scene.add(points)
    renderer.domElement.addEventListener("webglcontextlost", this.invalidate)
    renderer.domElement.addEventListener("webglcontextrestored", this.invalidate)
  }

  poll(texture: Texture, revision: number, nativeWeight: number, outsideFade: number): UniformTransmissionState {
    const weight = Math.fround(nativeWeight), fade = Math.fround(outsideFade)
    if (this.disposed || !Number.isSafeInteger(revision) || revision < 0
      || !Number.isFinite(weight) || !Number.isFinite(fade) || weight < 0 || weight > 1 || fade < 0 || fade > 1) return "pending"
    const old = this.entry
    const matches = old?.texture === texture && old.revision === revision && old.weight === weight
    // Settled epochs are a pure CPU cache lookup. Context events invalidate it.
    if (matches && !old.query && weight === fade) return old.state
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    if (gl.isContextLost()) return "pending"
    if (weight !== fade) return "varying"
    if (matches) {
      if (old.query && gl.getQueryParameter(old.query, gl.QUERY_RESULT_AVAILABLE)) {
        old.state = gl.getQueryParameter(old.query, gl.QUERY_RESULT) ? "varying" : "uniform"
        gl.deleteQuery(old.query)
        old.query = undefined
      }
      return old.state
    }
    if (old?.query) gl.deleteQuery(old.query)
    this.entry = undefined
    const {width, height} = (texture.image ?? {}) as {width: number, height: number}
    const count = width * height
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1
      || !Number.isSafeInteger(count) || count > 1048576
      || gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY)
      || gl.getQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, gl.CURRENT_QUERY)) return "pending"
    if (this.vertices !== count) {
      this.geometry.dispose()
      this.geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3))
      this.geometry.setDrawRange(0, count)
      this.vertices = count
    }
    const query = gl.createQuery()
    if (!query) return "pending"
    this.material.uniforms.transmission.value = texture
    this.material.uniforms.weight.value = weight
    const renderer = this.renderer, target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(), auto = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.setRenderTarget(this.target)
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
      try { renderer.render(this.scene, this.camera) }
      finally { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE) }
      this.entry = {texture, revision, weight, query, state: "pending"}
    } finally {
      renderer.autoClear = auto
      renderer.setRenderTarget(target, face, mip)
      if (!this.entry) gl.deleteQuery(query)
    }
    return "pending"
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.renderer.domElement.removeEventListener("webglcontextlost", this.invalidate)
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.invalidate)
    if (this.entry?.query) (this.renderer.getContext() as WebGL2RenderingContext).deleteQuery(this.entry.query)
    this.entry = undefined
    this.geometry.dispose()
    this.material.dispose()
    this.target.dispose()
  }
}
