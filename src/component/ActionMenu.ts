import { PointMenu } from "./PointMenu.js"

export interface ActionMenuItem {
  label: string
  /** What is on show already: said, and not offered again. */
  shown?: boolean
  open: () => void
}

/** A short list of actions on what was clicked, where it was: a witness, or the map. */
export class ActionMenu {
  static readonly CSS = `${PointMenu.CSS}
.action-menu {
  position: fixed; flex-direction: column; min-width: 11em; padding: .3em 0;
  background: light-dark(#fff, #1e1f22); color: light-dark(#222, #e6e6e6);
  border: 1px solid light-dark(#ccc, #4a4c52); border-radius: 8px; box-shadow: 0 6px 20px rgba(0, 0, 0, .3);
  font: 14px/1.35 system-ui, sans-serif; text-align: left;
}
.action-menu:not([hidden]) { display: flex; }
.action-menu .menu-name { padding: .3em .9em .4em; max-width: 20em; font-size: .85em; opacity: .7; }
.action-menu button { padding: .45em .9em; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.action-menu button:hover:not(:disabled), .action-menu button:focus-visible { background: light-dark(#eef, #3a3d46); outline: none; }
.action-menu button:disabled { opacity: .45; cursor: default; }
@media (pointer: coarse) { .action-menu button { min-height: 44px; } }
`
  private readonly menu = document.createElement("div")
  private readonly point = document.createElement("span")

  constructor(root: ShadowRoot) {
    this.menu.className = "action-menu point-menu"
    this.menu.setAttribute("role", "menu")
    this.menu.setAttribute("popover", "manual")
    this.menu.hidden = true
    this.point.className = "menu-point"
    root.append(this.point, this.menu)
  }

  /** @param name What the actions are on, written above them; undefined when they say it themselves. */
  open(name: string | undefined, items: readonly ActionMenuItem[], clientX: number, clientY: number): void {
    this.close()
    const title = document.createElement("span")
    title.className = "menu-name"
    title.textContent = name ?? ""
    title.hidden = name === undefined
    this.menu.setAttribute("aria-label", name ?? items.map(({ label }) => label).join(", "))
    this.menu.replaceChildren(title, ...items.map(({ label, shown, open }) => {
      const button = document.createElement("button")
      button.type = "button"
      button.setAttribute("role", "menuitem")
      button.textContent = label
      button.disabled = shown === true
      button.addEventListener("click", () => {
        this.close()
        open()
      })
      return button
    }))
    PointMenu.open(this.menu, this.point, clientX, clientY)
    this.menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true })
    document.addEventListener("pointerdown", this.closeOutside, true)
    window.addEventListener("keydown", this.closeOnEscape, true)
    window.addEventListener("scroll", this.closeOnScroll, true)
  }

  close(): void {
    if (this.menu.hidden) return
    PointMenu.close(this.menu)
    document.removeEventListener("pointerdown", this.closeOutside, true)
    window.removeEventListener("keydown", this.closeOnEscape, true)
    window.removeEventListener("scroll", this.closeOnScroll, true)
  }

  private readonly closeOutside = (event: Event): void => {
    if (!event.composedPath().includes(this.menu)) this.close()
  }

  private readonly closeOnScroll = (): void => this.close()

  /** The menu alone: the same key leaves the full screen, or an inspection, of what is under it. Heard on the window, before the document they listen to. */
  private readonly closeOnEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return
    event.stopPropagation()
    event.preventDefault()
    this.close()
  }
}
