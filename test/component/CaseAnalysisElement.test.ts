import { afterEach, describe, expect, it, vi } from "vitest"
import { CaseAnalysisElement } from "../../src/component/CaseAnalysisElement.js"
import type { CaseAnalysisSource } from "../../src/component/CaseAnalysisElement.js"
import { ModuleRegistry } from "../../src/modules/ModuleRegistry.js"
import type { OrientationProvider, OrientationRequest } from "../../src/engine/orientation/OrientationProvider.js"
import type { CaseJson } from "../../src/engine/persistence/caseJson.js"

const caseJson = { id: "C1", events: [{ type: "event", eventType: "sighting", id: "a", title: "Anne", url: "a.json" }] } as CaseJson

const source = (): CaseAnalysisSource => ({
  caseJson: () => caseJson,
  readings: async () => [],
  recording: async () => undefined,
  interview: async () => undefined,
  openAccount: () => undefined,
  report: async () => ({ caseJson, caseUrl: "https://example.org/case.json", recordings: new Map() }),
  labels: () => new Map([["a", "Anne"]])
})

/** A tool that codes the colour each account states, and reads back one rank. */
const tool = (sent: OrientationRequest[]): OrientationProvider => ({
  engine: "Tool",
  exportCase: request => {
    sent.push(request)
    return {
      fileName: "tool.json", mediaType: "application/json", text: "{}",
      codings: [{ profile: "a", episodes: [{ event: "a" }], values: [
        { field: "colour", codes: ["2"], origin: "said", said: "orange" },
        { field: "sound", codes: [null], why: "nothing said" }
      ] }]
    }
  },
  readResults: () => ({ provider: "tool", engine: { name: "Tool", version: "1" }, profiles: [{ id: "a", episodes: [{ event: "a" }],
    configurations: [{ label: "All", top: [{ rank: 1, family: "PLANE", score: 0.5 }] }] }] })
})

describe("<rr0-case-analysis>", () => {
  afterEach(() => {
    ModuleRegistry.uninstall("test-tools")
    document.body.innerHTML = ""
  })

  it("says there is nothing to analyse when the case has no reading and no module brings a tool", async () => {
    const element = CaseAnalysisElement.create(source())
    document.body.append(element)
    await element.ready
    await vi.waitFor(() => expect(element.shadowRoot!.querySelector(".empty")).not.toBeNull())
    expect(element.shadowRoot!.querySelector("rr0-case-export")).not.toBeNull()
  })

  it("codes the case for each tool a module brings, value by value with where each came from, and reads back its ranks", async () => {
    const sent: OrientationRequest[] = []
    ModuleRegistry.install({ id: "test-tools", name: "Tests", contributes: { orientation: [{ id: "tool", name: "Tool", credit: "Tests", creditUrl: "https://example.org", create: () => tool(sent) }] } })
    const host = { ...source(), recording: async (id: string) => id === "a" ? { version: 5, id: "a" } as never : undefined }
    const element = CaseAnalysisElement.create(host)
    document.body.append(element)
    await element.ready
    const root = element.shadowRoot!
    await vi.waitFor(() => expect(root.querySelector('[data-tool="tool"] [data-action="code"]')).not.toBeNull())
    expect(root.querySelector(".empty")).toBeNull()
    ;(root.querySelector('[data-tool="tool"] [data-action="code"]') as HTMLButtonElement).click()
    await vi.waitFor(() => expect(root.querySelector('[data-profile="a"]')).not.toBeNull())
    expect(sent[0].accounts.map(account => account.event)).toEqual(["a"])
    const rows = [...root.querySelectorAll<HTMLTableRowElement>('[data-profile="a"] tr[data-field]')]
    expect(rows.map(row => [...row.cells].map(cell => cell.textContent))).toEqual([
      ["colour", "2", "said", "« orange »"],
      ["sound", "unknown", "", "nothing said"]
    ])
    expect(root.querySelector('[data-tool="tool"] [data-action="download"]')).not.toBeNull()
    const picker = root.querySelector<HTMLInputElement>('[data-tool="tool"] input[type="file"]')!
    Object.defineProperty(picker, "files", { value: [{ name: "results.json", text: async () => "{}" }] })
    picker.dispatchEvent(new Event("change"))
    await vi.waitFor(() => expect(root.querySelector("rr0-orientations")).not.toBeNull())
    const ranks = root.querySelector("rr0-orientations")!.shadowRoot!
    await vi.waitFor(() => expect(ranks.querySelector("td")).not.toBeNull())
    expect(ranks.textContent).toContain("PLANE")
  })
})
