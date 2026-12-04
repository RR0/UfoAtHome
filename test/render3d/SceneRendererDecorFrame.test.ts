import { describe, expect, it } from "vitest"
import { Box3, BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from "three"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"

type Frame = NonNullable<ReturnType<SceneRenderer["decorScreenFrame"]>>

/** A renderer with no WebGL context, holding one 6 m cube standing on the ground `northM` ahead of an eye at 1.6 m looking north
 * (see SceneRendererPerformance for the same way of building one), the picture a plain pinhole's. */
class DecorFrameScene {
  readonly renderer: SceneRenderer

  constructor(northM: number, headingDeg = 0) {
    const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 1000)
    camera.position.set(0, 1.6, 0)
    camera.lookAt(0, 1.6, -1)
    camera.updateMatrixWorld()
    const group = new Group()
    const cube = new Mesh(new BoxGeometry(6, 6, 6), new MeshBasicMaterial())
    cube.position.y = 3
    group.add(cube)
    group.position.set(0, 0, -northM)
    group.rotation.y = -headingDeg * Math.PI / 180
    this.renderer = Object.assign(Object.create(SceneRenderer.prototype), {
      camera, decorGroups: new Map([["cube", group]]),
      bodyCornerScratch: new Vector3(), bodyBoxScratch: new Box3(), decorFrameScratch: new Matrix4(), decorPartMatrix: new Matrix4(),
      decorPartScratch: new Box3(), decorFaceCentreScratch: new Vector3(), decorFaceNormalScratch: new Vector3(),
      screenPointOf(direction: Vector3) {
        const local = direction.clone().applyQuaternion(camera.quaternion.clone().invert())
        if (local.z >= 0) return undefined
        const tanHalf = Math.tan(30 * Math.PI / 180)
        return { ndcX: local.x / -local.z / (camera.aspect * tanHalf), ndcY: local.y / -local.z / tanHalf }
      }
    }) as SceneRenderer
  }

  frame(): Frame | undefined {
    return this.renderer.decorScreenFrame("cube")
  }
}

describe("a decor object's frame as its own box on the picture", () => {
  it("draws its twelve edges in pieces, and dashes those at its back: seen square on, only the face towards the eye is whole", () => {
    const frame = new DecorFrameScene(20).frame()!
    expect(frame.edges).toHaveLength(12)
    expect(frame.edges.every(edge => edge.points.length === 17)).toBe(true)
    // Square on from below its roof: the south face only is seen, its four edges whole, the eight others behind it.
    expect(frame.edges.filter(edge => !edge.hidden)).toHaveLength(4)
  })

  it("shows two faces whole once the object is turned, their seven edges, and the five others dashed", () => {
    const frame = new DecorFrameScene(20, 30).frame()!
    expect(frame.edges.filter(edge => !edge.hidden)).toHaveLength(7)
  })

  it("puts its handles on its outline: the top one on the highest middle of an edge of its roof, above every side handle", () => {
    const { handles } = new DecorFrameScene(20, 30).frame()!
    expect(handles.n.ndcY).toBeGreaterThan(handles.e.ndcY)
    expect(handles.n.ndcY).toBeGreaterThan(handles.w.ndcY)
    expect(handles.s.ndcY).toBeLessThan(handles.e.ndcY)
    expect(handles.e.ndcX).toBeGreaterThan(handles.w.ndcX)
    expect(handles.ne.ndcX).toBeGreaterThan(handles.nw.ndcX)
    expect(handles.se.ndcX).toBeGreaterThan(handles.sw.ndcX)
  })

  it("has no frame of its own when part of it is behind the eye", () => {
    expect(new DecorFrameScene(2).frame()).toBeUndefined()
  })
})
