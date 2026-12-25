import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"

/** The outside of a plain car, seen from the seat inside it, is not in the picture: it must not hide a phenomenon either. */
describe("A box round the eye", () => {
  const shell = new Mesh(new BoxGeometry(1.7, 1, 2), new MeshBasicMaterial())
  shell.position.set(10, 1.7, -4)
  shell.rotation.y = 0.6
  shell.updateMatrixWorld()

  it("is told from the same box seen from outside", () => {
    expect(SceneRenderer.isShellRound(shell, new Vector3(10.2, 1.8, -4.3))).toBe(true)
    expect(SceneRenderer.isShellRound(shell, new Vector3(10, 1.7, 0))).toBe(false)
  })

  it("hides what is behind it when its inside is drawn, as any other shape does", () => {
    const at = new Vector3()
    expect(SceneRenderer.isShellRound(new Mesh(new BoxGeometry(2, 2, 2), new MeshBasicMaterial({ side: DoubleSide })), at)).toBe(false)
    expect(SceneRenderer.isShellRound(new Mesh(new SphereGeometry(2), new MeshBasicMaterial()), at)).toBe(false)
  })
})
