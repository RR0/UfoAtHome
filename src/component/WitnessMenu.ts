import { PointMenu } from "./PointMenu.js"

/** Asked by the picture or the map when a witness on it is right-clicked, or held under a finger: cancelled by whoever opens a menu on them, in place of the browser's. */
export const WITNESS_MENU_EVENT = "witnessmenu"
/** Fired by `<rr0-sighting>` before it shows what was picked in that menu: cancelled by a case that already shows it beside. */
export const WITNESS_OPEN_EVENT = "witnessopen"

export interface WitnessMenuDetail {
  /** Their account (see WitnessAccount.key). */
  key: string
  clientX: number
  clientY: number
}

export interface WitnessOpenDetail {
  /** The address of what is to be shown: the recording of their account, or of their reading when it has its own. */
  url: string
}

export interface WitnessMenuItem {
  label: string
  /** What is on show already: said, and not offered again. */
  shown: boolean
  open: () => void
}

/** What a right click or a long press on a witness offers of theirs, where it was clicked. */
export class WitnessMenu {
  static readonly CSS = `${PointMenu.CSS}
.witness-menu {
  position: fixed; flex-direction: column; min-width: 11em; padding: .3em 0;
  background: light-dark(#fff, #1e1f22); color: light-dark(#222, #e6e6e6);
  border: 1px solid light-dark(#ccc, #4a4c52); border-radius: 8px; box-shadow: 0 6px 20px rgba(0, 0, 0, .3);
  font: 14px/1.35 system-ui, sans-serif; text-align: left;
}
.witness-menu:not([hidden]) { display: flex; }
.witness-menu .witness-name { padding: .3em .9em .4em; max-width: 20em; font-size: .85em; opacity: .7; }
.witness-menu button { padding: .45em .9em; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.witness-menu button:hover:not(:disabled), .witness-menu button:focus-visible { background: light-dark(#eef, #3a3d46); outline: none; }
.witness-menu button:disabled { opacity: .45; cursor: default; }
@media (pointer: coarse) { .witness-menu button { min-height: 44px; } }
`
  private readonly menu = document.createElement("div")
  private readonly point = document.createElement("span")

  constructor(root: ShadowRoot) {
    this.menu.className = "witness-menu point-menu"
    this.menu.setAttribute("role", "menu")
    this.menu.setAttribute("popover", "manual")
    this.menu.hidden = true
    this.point.className = "menu-point"
    root.append(this.point, this.menu)
  }

  open(name: string, items: readonly WitnessMenuItem[], clientX: number, clientY: number): void {
    this.close()
    const title = document.createElement("span")
    title.className = "witness-name"
    title.textContent = name
    this.menu.setAttribute("aria-label", name)
    this.menu.replaceChildren(title, ...items.map(({ label, shown, open }) => {
      const button = document.createElement("button")
      button.type = "button"
      button.setAttribute("role", "menuitem")
      button.textContent = label
      button.disabled = shown
      button.addEventListener("click", () => {
        this.close()
        open()
      })
      return button
    }))
    PointMenu.open(this.menu, this.point, clientX, clientY)
    this.menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true })
    document.addEventListener("pointerdown", this.closeOutside, true)
    document.addEventListener("keydown", this.closeOnEscape, true)
    window.addEventListener("scroll", this.closeOnScroll, true)
  }

  close(): void {
    if (this.menu.hidden) return
    PointMenu.close(this.menu)
    document.removeEventListener("pointerdown", this.closeOutside, true)
    document.removeEventListener("keydown", this.closeOnEscape, true)
    window.removeEventListener("scroll", this.closeOnScroll, true)
  }

  private readonly closeOutside = (event: Event): void => {
    if (!event.composedPath().includes(this.menu)) this.close()
  }

  private readonly closeOnScroll = (): void => this.close()

  /** The menu alone: the same key leaves the full screen, or an inspection, of what is under it. */
  private readonly closeOnEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return
    event.stopPropagation()
    event.preventDefault()
    this.close()
  }
}
