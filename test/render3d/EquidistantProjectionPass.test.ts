import { PictureMapping } from "../../src/render3d/PictureMapping.js"
import { describe, expect, it } from "vitest"
import { CubeCamera, Euler, Quaternion, Vector3, WebGLCoordinateSystem, WebGLCubeRenderTarget, PerspectiveCamera, Scene, type WebGLRenderer, WebGLRenderTarget } from "three"
import { EquidistantProjectionPass } from "../../src/render3d/EquidistantProjectionPass.js"

/** directionFor as a pure function of the pass's own aspect, for the round trip below. */
function directionFor(ndcX: number, ndcY: number, fovDeg: number, aspect: number) {
  const halfFovRad = ((fovDeg / 2) * Math.PI) / 180
  const ax = ndcX * aspect * halfFovRad
  const ay = ndcY * halfFovRad
  const theta = Math.hypot(ax, ay)
  if (theta < 1e-6) return { x: 0, y: 0, z: -1 }
  const sin = Math.sin(theta)
  return { x: (ax / theta) * sin, y: (ay / theta) * sin, z: -Math.cos(theta) }
}

describe("EquidistantProjectionPass.ndcFor", () => {
  it("is the inverse of directionFor across the frame", () => {
    for (const [ndcX, ndcY] of [[0, 0], [0.5, 0], [0, -0.7], [0.9, 0.9], [-1, 0.3]]) {
      const back = EquidistantProjectionPass.ndcFor(directionFor(ndcX, ndcY, 60, 16 / 9), 60, 16 / 9)
      expect(back).toBeDefined()
      expect(back!.ndcX).toBeCloseTo(ndcX, 9)
      expect(back!.ndcY).toBeCloseTo(ndcY, 9)
    }
  })

  it("puts a direction beyond the frame beyond ±1, and one behind the camera nowhere", () => {
    // 60° up through a 60° field: twice the half-field, so twice the frame's own edge.
    const up = EquidistantProjectionPass.ndcFor({ x: 0, y: Math.sin(Math.PI / 3), z: -Math.cos(Math.PI / 3) }, 60, 16 / 9)
    expect(up!.ndcY).toBeCloseTo(2, 9)
    expect(EquidistantProjectionPass.ndcFor({ x: 0, y: 0, z: 1 }, 60, 16 / 9)).toBeUndefined()
  })
})

describe("EquidistantProjectionPass.faceRegions", () => {
  /** A cube camera turned like the eye, as renderThroughCube turns it — three's own face cameras. */
  function faceCameras(rotation: Quaternion): PerspectiveCamera[] {
    const cube = new CubeCamera(0.1, 1000, new WebGLCubeRenderTarget(16))
    // Its faces are only turned their ways once told the coordinate system, as the pass does.
    cube.coordinateSystem = WebGLCoordinateSystem
    cube.updateCoordinateSystem()
    cube.quaternion.copy(rotation)
    cube.updateMatrixWorld()
    return cube.children as PerspectiveCamera[]
  }

  it("draws of an 85° field only the front face whole, the two sides in bands, and nothing behind", () => {
    const rotation = new Quaternion().setFromEuler(new Euler(0.66, -0.6, 0, "YXZ"))
    const regions = EquidistantProjectionPass.faceRegions(faceCameras(rotation), rotation, 85, 16 / 9, 1000)
    const [px, nx, , , pz, nz] = regions
    expect(nz).toEqual({ x: 0, y: 0, width: 1000, height: 1000 })
    expect(pz).toBeUndefined()
    // Each side needed from the seam out to the picture's edge, some half of the face: not whole.
    for (const side of [px!, nx!]) expect(side.width).toBeLessThan(600)
  })

  it("covers the seams of pitched wide views without drawing a hidden hemisphere", () => {
    const size = 1024, aspect = 16 / 9
    for (const [field, pitch] of [[65, -12], [65, 50], [75, 20], [85, 38], [85, -63], [100, 50], [100, 85]]) {
      const rotation = new Quaternion().setFromEuler(new Euler(pitch * Math.PI / 180, .6, 0, "YXZ"))
      const cameras = faceCameras(rotation)
      const kind = PictureMapping.eye(rotation)
      const regions = EquidistantProjectionPass.faceRegions(cameras, rotation, field, aspect, size, kind)
      if (field === 85) expect(regions.filter(r => r?.width === size && r.height === size).length).toBe(1)
      for (let i = -65; i <= 65; i++) for (let j = -37; j <= 37; j++) {
        const d = PictureMapping.direction(kind, i / 65, j / 37, field * Math.PI / 360, aspect)!
        const ray = new Vector3(d.x, d.y, d.z).applyQuaternion(rotation)
        for (const [index, camera] of cameras.entries()) {
          const point = ray.clone().applyMatrix4(camera.matrixWorldInverse)
          if (point.z >= 0) continue
          point.applyMatrix4(camera.projectionMatrix)
          if (Math.max(Math.abs(point.x), Math.abs(point.y)) > 1) continue
          const x = (1 + point.x) * size / 2, y = (1 + point.y) * size / 2
          const r = regions[index]
          if (!r || x < r.x || x > r.x + r.width || y < r.y || y > r.y + r.height) {
            throw new Error(`Missing face ${index} at ${field}°, pitch ${pitch}°, pixel ${x}, ${y}`)
          }
        }
      }
    }
  })

  /*
   * three gives its cube cameras a NEGATIVE field, which turns each face's picture over: a region
   * found through an assumed +90° lands on the far side of its face, and the picture shows a band
   * of stale sky where the side it needed should be.
   */
  it("finds each band on the side of its face that meets the front one", () => {
    const rotation = new Quaternion()
    const cameras = faceCameras(rotation)
    const [px, nx] = EquidistantProjectionPass.faceRegions(cameras, rotation, 85, 16 / 9, 1000)
    cameras.forEach(camera => camera.updateMatrixWorld())
    for (const [face, region] of [[0, px!], [1, nx!]] as const) {
      // 50° from the axis towards this face: in the picture (whose side is 75° out) and on this face.
      const axis = new Vector3(0, 0, -1).transformDirection(cameras[face].matrixWorld)
      const seen = axis.clone().multiplyScalar(Math.sin((50 * Math.PI) / 180)).add(new Vector3(0, 0, -Math.cos((50 * Math.PI) / 180)))
      // And its mirror across the face's centre, 130° from the axis: behind the observer.
      const unseen = axis.clone().multiplyScalar(Math.sin((50 * Math.PI) / 180)).add(new Vector3(0, 0, Math.cos((50 * Math.PI) / 180)))
      const pixelX = (direction: Vector3) => ((direction.add(cameras[face].position).project(cameras[face]).x + 1) / 2) * 1000
      const inside = (x: number) => x >= region.x && x <= region.x + region.width
      expect(inside(pixelX(seen))).toBe(true)
      expect(inside(pixelX(unseen))).toBe(false)
    }
  })
})

describe("EquidistantProjectionPass.supports", () => {
  it("draws through the cube once a single source would blow its centre up, not only once it cannot reach the corners", () => {
    expect(EquidistantProjectionPass.centreDensity(60, 16 / 9)).toBeCloseTo(0.59, 2)
    expect(EquidistantProjectionPass.centreDensity(75, 16 / 9)).toBeCloseTo(0.32, 2)
    // The usual eye keeps its single source; Chelyabinsk's 75° no longer draws its decor three times too big.
    expect(EquidistantProjectionPass.supports(60, 16 / 9)).toBe(true)
    expect(EquidistantProjectionPass.supports(62, 16 / 9)).toBe(true)
    expect(EquidistantProjectionPass.supports(70, 16 / 9)).toBe(false)
    expect(EquidistantProjectionPass.supports(75, 16 / 9)).toBe(false)
  })
})

describe("PictureMapping, a curved screen's picture", () => {
  const aspect = 32 / 9
  const halfFovRad = 20 * Math.PI / 180

  it("finds every point of the picture back from its direction", () => {
    for (const [ndcX, ndcY] of [[0, 0], [0.7, -0.4], [-1, 1], [0.3, 0.9]]) {
      const direction = PictureMapping.direction("cylindrical", ndcX, ndcY, halfFovRad, aspect)!
      const back = PictureMapping.ndc("cylindrical", direction, halfFovRad, aspect)!
      expect(back.ndcX).toBeCloseTo(ndcX, 9)
      expect(back.ndcY).toBeCloseTo(ndcY, 9)
    }
  })

  it("keeps the verticals of the sky vertical, and goes round evenly", () => {
    const low = PictureMapping.ndc("cylindrical", { x: Math.sin(0.5), y: 0.1, z: -Math.cos(0.5) }, halfFovRad, aspect)!
    const high = PictureMapping.ndc("cylindrical", { x: Math.sin(0.5), y: 2, z: -Math.cos(0.5) }, halfFovRad, aspect)!
    expect(high.ndcX).toBeCloseTo(low.ndcX, 9)
    const twice = PictureMapping.ndc("cylindrical", { x: Math.sin(1), y: 0, z: -Math.cos(1) }, halfFovRad, aspect)!
    expect(twice.ndcX).toBeCloseTo(2 * low.ndcX, 9)
  })

  it("has a pinhole source that holds its every corner, or says none can", () => {
    const tanHalfY = PictureMapping.sourceTanHalfY("cylindrical", 40, 16 / 9)
    for (const [ndcX, ndcY] of [[1, 1], [-1, -1], [1, 0], [0, 1]]) {
      const direction = PictureMapping.direction("cylindrical", ndcX, ndcY, halfFovRad, 16 / 9)!
      expect(Math.abs(direction.x / -direction.z)).toBeLessThanOrEqual(tanHalfY * 16 / 9 + 1e-9)
      expect(Math.abs(direction.y / -direction.z)).toBeLessThanOrEqual(tanHalfY + 1e-9)
    }
    // Half of 32:9 at 40° tall is turned past the quarter turn: only the cube holds it.
    expect(PictureMapping.sourceTanHalfY("cylindrical", 60, aspect)).toBe(Infinity)
    expect(EquidistantProjectionPass.supports(60, aspect, "cylindrical")).toBe(false)
  })
})


describe("an eye on a flat display", () => {
  const rad = Math.PI / 180
  const eye = (pitch: number) => PictureMapping.eye(new Quaternion().setFromEuler(new Euler(pitch * rad, .62, 0, "YXZ")))

  it("keeps a pitched horizon level in both single-source and wide cube views", () => {
    const aspect = 16 / 9
    for (const fov of [60, 75, 80, 85, 90, 100]) for (const pitch of [-50, -38, -27, -20, -8, 0, 8, 20, 27, 38, 50]) {
      if (Math.abs(pitch) > fov / 2) continue
      const kind = eye(pitch), half = fov * rad / 2
      expect(EquidistantProjectionPass.supports(fov, aspect, kind)).toBe(fov === 60)
      for (const x of [-1, -.5, 0, .5, 1]) {
        const d = PictureMapping.direction(kind, x, -pitch * rad / half, half, aspect)!
        expect(Math.atan2(d.y, -d.z) / rad).toBeCloseTo(-pitch, 9)
        expect(Math.asin(d.x)).toBeCloseTo(x * half * aspect, 9)
      }
    }
  })

  it("keeps a sphere 35 degrees off axis within 3 percent of its central diameter", () => {
    const aspect = 16 / 9, half = Math.PI / 6
    const at = (turn: number, rise: number) => PictureMapping.ndc(eye(0), {
      x: Math.sin(rad * turn) * Math.cos(rad * rise), y: Math.sin(rad * rise), z: -Math.cos(rad * turn) * Math.cos(rad * rise)
    }, half, aspect)!
    const width = (at(36, 0).ndcX - at(34, 0).ndcX) * aspect
    const height = at(35, 1).ndcY - at(35, -1).ndcY
    expect(width * 30).toBeCloseTo(2, 8)
    expect(Math.abs(height / width - 1)).toBeLessThan(.03)
  })

  it("limits stretching as the lights cross the 65° field in Lubbock", () => {
    const aspect = 16 / 9, half = 32.5 * rad
    // Half a degree either side of the central meridian, measured on the sky.
    // The top of the frame used to magnify that width more than fourfold.
    const offset = .5 * rad
    for (let pitch = -90; pitch <= 90; pitch++) {
      const kind = eye(pitch)
      const scaleAt = (rise: number) => {
        const point = PictureMapping.ndc(kind, {
          x: Math.sin(offset), y: Math.sin(rise) * Math.cos(offset), z: -Math.cos(rise) * Math.cos(offset)
        }, half, aspect)!
        return point.ndcX * aspect * half / offset
      }
      expect(Math.abs(scaleAt(0) - 1)).toBeLessThan(.08)
      expect(Math.abs(scaleAt(Math.sign(pitch) * half) - 1)).toBeLessThan(.4)
    }
  })

  it("keeps the corners moving smoothly through the change of projection", () => {
    const aspect = 16 / 9
    for (const field of [60, 65]) {
      const corner = (pitch: number) => PictureMapping.direction(eye(pitch), 1, 1, field * rad / 2, aspect)!
      let previous = corner(-90)
      for (let pitch = -89; pitch <= 90; pitch++) {
        const next = corner(pitch)
        // The projection alone used to move the sky by over 2° for a 1° turn.
        expect(Math.hypot(next.x - previous.x, next.y - previous.y, next.z - previous.z)).toBeLessThan(rad)
        if (field === 60) expect(EquidistantProjectionPass.supports(field, aspect, eye(pitch))).toBe(true)
        previous = next
      }
    }
  })

  it("keeps a small disc round across the picture at either pole and eases into it during the climb", () => {
    const aspect = 16 / 9, step = 1e-5
    for (const [field, pitch] of [[65, 55], [65, 87], [65, -90], [100, -87], [100, 90]]) {
      const kind = eye(pitch), half = field * rad / 2
      const ray = (x: number, y: number) => {
        const d = PictureMapping.direction(kind, x, y, half, aspect)!
        return new Vector3(d.x, d.y, d.z)
      }
      // The extreme corner used to stretch by 26% at 65° and 82% at 100°.
      // Equal pixel steps should span equal angles in every direction.
      for (const [x, y] of [[0, 0], [.5, 0], [0, .5 * aspect], [-.72, .86], [1, -1], [1, 1]]) {
        const dx = ray(x + step / aspect, y).sub(ray(x - step / aspect, y))
        const dy = ray(x, y + step).sub(ray(x, y - step))
        const tolerance = pitch === 55 ? .07 : 1e-8
        expect(Math.abs(dx.length() / dy.length() - 1)).toBeLessThan(tolerance)
        expect(Math.abs(dx.normalize().dot(dy.normalize()))).toBeLessThan(tolerance)
      }
    }
  })

  it("rotates the sky at the poles and keeps the central scale and source bounds in step with the rays", () => {
    const aspect = 16 / 9
    for (const pitch of [-90, -87, -53, 38, 55, 87, 90]) for (const field of [60, 65, 100]) {
      const kind = eye(pitch), half = field * rad / 2
      expect(PictureMapping.shaderCode(kind)).toBeGreaterThan(1.5)
      const ray = (x: number, y: number) => PictureMapping.direction(kind, x, y, half, aspect)!
      expect(Math.asin(ray(0, 1).y)).toBeCloseTo(half, 9)
      expect(ray(0, 1e-5).y / 1e-5).toBeCloseTo(PictureMapping.centreHalfHeight(kind, half), 8)
      if (Math.abs(pitch) >= 87) {
        expect(ray(.5, 0).x).toBeCloseTo(ray(0, .5 * aspect).y, 9)
        expect(Math.acos(-ray(1, 1).z) / rad).toBeCloseTo(PictureMapping.cornerHalfAngleDeg(kind, field, aspect), 9)
      }
    }
  })

  it("preserves picks and fits the source throughout the transition to wide fields", () => {
    for (const pitch of [-80, -61.5, -50, -40, -19, 0, 12, 24, 39, 55, 69, 79, 90]) {
      const kind = eye(pitch)
      for (const aspect of [9 / 16, 1, 16 / 9, 2.4]) for (const fov of [21, 45, 60, 63, 65, 67, 72, 75, 78, 85, 92, 100, 110, 125]) {
        const half = fov * rad / 2
        const extent = PictureMapping.sourceTanHalfY(kind, fov, aspect)
        for (const x of [-1, -.72, 0, .35, 1]) for (const y of [-1, -.4, 0, .93, 1]) {
          const d = PictureMapping.direction(kind, x, y, half, aspect)!
          const point = PictureMapping.ndc(kind, d, half, aspect)!
          expect(point.ndcX).toBeCloseTo(x, 8)
          expect(point.ndcY).toBeCloseTo(y, 8)
          if (isFinite(extent)) {
            expect(Math.abs(d.x)).toBeLessThanOrEqual(-d.z * aspect * extent + 1e-8)
            expect(Math.abs(d.y)).toBeLessThanOrEqual(-d.z * extent + 1e-8)
          }
        }
      }
    }
  })
})

describe("transparent overlay resolves", () => {
  it("resolves once even when the overlay draws nothing, with the original sample count", () => {
    const target = new WebGLRenderTarget(1, 1, { samples: 4 })
    const info = { render: { frame: 0 } }
    const renderer = {
      info, autoClear: true,
      getClearColor: () => 0, getClearAlpha: () => 1,
      setRenderTarget() {}, setClearColor() {}, clear() {},
      render() { info.render.frame++ }
    } as unknown as WebGLRenderer
    EquidistantProjectionPass.drawTransparent(renderer, target, () => { info.render.frame++ })
    expect(info.render.frame).toBe(1)
    EquidistantProjectionPass.drawTransparent(renderer, target, () => {})
    expect(info.render.frame).toBe(2)
    expect(renderer.autoClear).toBe(true)
    expect(target.samples).toBe(4)
    target.samples = 0
    EquidistantProjectionPass.clearTransparent(renderer, target)
    expect(info.render.frame).toBe(2)
  })
})

describe("wide field rendering", () => {
  it.each([true, false])("preserves multisampling and restores the face target (explicit resolve %s)", explicit => {
    const pass = new EquidistantProjectionPass(960, 440)
    const scene = new Scene()
    const camera = new PerspectiveCamera(65, 960 / 440, .1, 1000)
    const faces = Array.from({ length: 6 }, () => ({}))
    const saved = {}
    const source = { __webglFramebuffer: saved, __webglMultisampledFramebuffer: explicit ? {} : undefined }
    let current: WebGLRenderTarget | null = null
    const resolved: number[] = [], copied: number[] = []
    const renderer = {
      coordinateSystem: WebGLCoordinateSystem,
      capabilities: { maxCubemapSize: 4096, reversedDepthBuffer: false },
      shadowMap: { autoUpdate: true },
      initRenderTarget() {},
      properties: { get: (target: WebGLRenderTarget) => target instanceof WebGLCubeRenderTarget ? { __webglFramebuffer: faces } : source },
      getRenderTarget: () => current,
      setRenderTarget(target: WebGLRenderTarget | null, index: number) {
        current = target
        if (target instanceof WebGLCubeRenderTarget) copied.push(index)
      },
      render(subject: Scene) {
        if (subject === scene) {
          expect(current?.samples).toBe(4)
          resolved.push(faces.indexOf(source.__webglFramebuffer))
        } else if (current && !(current instanceof WebGLCubeRenderTarget)) {
          expect(current.samples).toBe(0)
          expect(current.depthBuffer).toBe(false)
        }
      }
    } as unknown as WebGLRenderer
    pass.render(renderer, scene, camera, camera.fov)
    expect(resolved.length).toBeGreaterThan(1)
    if (explicit) {
      expect(new Set(resolved).size).toBe(resolved.length)
      expect(resolved).not.toContain(-1)
      expect(copied).toHaveLength(0)
    } else {
      expect(resolved.every(index => index === -1)).toBe(true)
      expect(copied).toHaveLength(resolved.length)
    }
    expect(source.__webglFramebuffer).toBe(saved)
    expect(renderer.getRenderTarget()).toBeNull()
    pass.dispose()
  })
})
