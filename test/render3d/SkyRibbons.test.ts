import { describe, expect, it, vi } from "vitest"
import { BufferAttribute, BufferGeometry, Group, Mesh, ShaderLib } from "three"
import { PointLayerPass } from "../../src/render3d/PointLayerPass.js"
import { SkyRibbons } from "../../src/render3d/SkyRibbons.js"
import { PointSources } from "../../src/render3d/PointSources.js"

describe("SkyRibbons", () => {
  it("hooks into three's own projection line of the basic material, which would otherwise leave a ribbon at the source's pixels", () => {
    expect(ShaderLib.basic.vertexShader).toContain(PointSources.PROJECT_ANCHOR)
    const patched = SkyRibbons.patchOutput(ShaderLib.basic.vertexShader)
    expect(patched).toContain("uOutputHalfFovRad")
    expect(patched.indexOf("uOutputHalfFovRad")).toBeLessThan(patched.indexOf("void main"))
    // Hidden pixel by pixel, not vertex by vertex: a cloud of exhaust is far wider than the horizon is sharp.
    expect(patched).not.toContain("vColor.rgb *= 1.0 - covered;")
    const fragment = SkyRibbons.patchOutputFragment(ShaderLib.basic.fragmentShader)
    expect(fragment).toContain("diffuseColor.rgb *= 1.0 - covered;")
    expect(fragment.indexOf("uniform sampler2D uOcclusion")).toBeLessThan(fragment.indexOf("void main"))
  })

  it("is one twin per material, drawn without depth", () => {
    const material = SkyRibbons.material()
    const twin = SkyRibbons.outputMaterial(material)
    expect(SkyRibbons.outputMaterial(material)).toBe(twin)
    expect(twin.depthTest).toBe(false)
    expect(twin.vertexColors).toBe(true)
    const dispose = vi.spyOn(twin, "dispose")
    material.dispose()
    expect(dispose).toHaveBeenCalledOnce()
    expect(SkyRibbons.outputMaterial(material)).not.toBe(twin)
  })

  it("drops the plume proxy when its whole group leaves the sky, including on an empty frame", () => {
    const sky = new Group(), launch = new Group()
    const plume = new Mesh(new BufferGeometry(), SkyRibbons.material())
    plume.geometry.setAttribute("position", new BufferAttribute(new Float32Array(9), 3))
    plume.geometry.setDrawRange(0, 3)
    launch.add(plume)
    sky.add(launch)
    const layer = new PointLayerPass(64, 36)
    const host = { points: () => launch.parent ? [plume] : [], clouds: () => [], sky }
    const inside = layer as unknown as { placeProxies(): void, scene: Group, proxies: Map<Mesh, Mesh> }
    expect(layer.take(host)).toBe(true)
    inside.placeProxies()
    layer.restore()
    expect(inside.proxies.size).toBe(1)
    launch.visible = false
    expect(layer.take(host)).toBe(false)
    expect(inside.proxies.size).toBe(1)
    launch.removeFromParent()
    expect(plume.parent).toBe(launch)
    expect(layer.take(host)).toBe(false)
    expect(inside.proxies.size).toBe(0)
    expect(inside.scene.children).toHaveLength(0)
    layer.dispose()
  })

  it("is taken into the picture's own layer while it has something to draw, and left alone when it has none", () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(9), 3))
    geometry.setDrawRange(0, 0)
    const ribbon = new Mesh(geometry, SkyRibbons.material())
    SkyRibbons.track(ribbon)
    const layer = new PointLayerPass(64, 36)
    const host = { points: () => [ribbon], clouds: () => [], sky: ribbon }
    expect(layer.take(host)).toBe(false)
    geometry.setDrawRange(0, 3)
    expect(layer.take(host)).toBe(true)
    expect(ribbon.visible).toBe(false)
    layer.restore()
    expect(ribbon.visible).toBe(true)
  })
})
