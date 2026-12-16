import { describe, expect, it, vi } from "vitest"

// Its own file, so that its window defines nothing before the case editor is made: the panel under its history (the scenario sweep; the
// readings compared and the HVS are in the case's analysis now, made when it is asked for) was defined only when a case was first shown, and a custom element defined later is upgraded only where it is connected.

// No WebGL nor 2D context in jsdom: whatever the scene or a canvas is asked answers nothing, which is all a case started blank needs.
const nothing = (): unknown => new Proxy(() => undefined, { get: (_target, key) => key === Symbol.iterator ? [][Symbol.iterator] : key === "then" ? undefined : nothing(), apply: () => undefined })
vi.mock("../../src/render3d/SceneRenderer.js", () => ({ SceneRenderer: class { constructor() { return nothing() as never } } }))
HTMLCanvasElement.prototype.getContext = (() => nothing()) as unknown as typeof HTMLCanvasElement.prototype.getContext
globalThis.ResizeObserver = class { observe(): void {} unobserve(): void {} disconnect(): void {} } as unknown as typeof ResizeObserver
globalThis.fetch = vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => "", arrayBuffer: async () => new ArrayBuffer(0) })) as unknown as typeof fetch

import { register, CASE_EDITOR_ELEMENT_NAME, type CaseEditorElement } from "../../src/component/CaseEditorElement.js"

describe("CaseEditorElement made before its panels are defined", () => {
  it("starts a case once taken out of the page, as New does when it replaces it", async () => {
    register()
    const editor = document.createElement(CASE_EDITOR_ELEMENT_NAME) as CaseEditorElement
    document.body.append(editor)
    editor.remove()
    await expect(editor.startCase()).resolves.toBeUndefined()
    const panels = ["scenario-sweep"].map(id => editor.shadowRoot!.getElementById(id) as unknown as { show?: unknown })
    expect(panels.map(panel => typeof panel.show)).toEqual(["function"])
    // What the editor's parts load of their own (their words in the page's language) is waited for while the page still exists.
    for (let round = 0; round < 3; round++) {
      await vi.dynamicImportSettled()
      await new Promise(resolve => setTimeout(resolve, 0))
    }
  })
})
