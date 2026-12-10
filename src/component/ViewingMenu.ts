import { PlayerIcons } from "./PlayerIcons.js"
import { NumberFields } from "./NumberFields.js"
import { Viewing } from "../engine/instrument/Viewing.js"
import type { UfoMessages } from "./messages/UfoMessages.js"

/**
 * What a reader said of how they look at their screen (see Viewing): whether it is a window onto the witness's sky, and the angle they see
 * its width under. The reader's, not a recording's: kept in the browser, for every player of every page, since the screen is the same.
 */
export class ViewingPreferences {
  static readonly WINDOW_KEY = "rr0-viewing-window"
  static readonly SCREEN_KEY = "rr0-viewing-screen-deg"
  static readonly CURVED_KEY = "rr0-viewing-curved"
  /** A screen seen from a little farther than it is wide, as a monitor on a desk is (ASSUMED until the reader says). */
  static readonly DEFAULT_SCREEN_DEG = 50

  static get window(): boolean {
    return ViewingPreferences.read(ViewingPreferences.WINDOW_KEY) === "true"
  }

  static set window(on: boolean) {
    ViewingPreferences.write(ViewingPreferences.WINDOW_KEY, on ? "true" : undefined)
  }

  /** Whether the reader's screen is curved, and seen from its centre of curvature (see Viewing.window). */
  static get curved(): boolean {
    return ViewingPreferences.read(ViewingPreferences.CURVED_KEY) === "true"
  }

  static set curved(curved: boolean) {
    ViewingPreferences.write(ViewingPreferences.CURVED_KEY, curved ? "true" : undefined)
  }

  /** The angle the reader sees their screen's width under, degrees. */
  static get screenDeg(): number {
    const stated = Number(ViewingPreferences.read(ViewingPreferences.SCREEN_KEY))
    return stated >= Viewing.MIN_SCREEN_DEG && stated <= Viewing.MAX_SCREEN_DEG ? stated : ViewingPreferences.DEFAULT_SCREEN_DEG
  }

  static set screenDeg(deg: number) {
    ViewingPreferences.write(ViewingPreferences.SCREEN_KEY, String(deg))
  }

  /** A browser that keeps nothing (a sandboxed frame, a private window refusing storage) forgets, and the player still works. */
  private static read(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }

  private static write(key: string, value: string | undefined): void {
    try {
      if (value === undefined) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    } catch {
      // Kept for this page only, then.
    }
  }
}

/**
 * The player's display settings, behind a button of its bar as on the video sites: whether the screen is a window onto the witness's sky,
 * whether it is flat or curved, and the angle the reader sees it under (see Viewing). Says what the window does, and why it does nothing for a recording made through
 * a device, whose frame is what it recorded.
 */
export class ViewingMenu {
  readonly button: HTMLButtonElement
  readonly panel: HTMLElement
  private readonly windowInput: HTMLInputElement
  private readonly windowLabel: HTMLElement
  private readonly screenInput: HTMLInputElement
  private readonly screenLabel: HTMLElement
  private readonly shapeInput: HTMLSelectElement
  private readonly shapeLabel: HTMLElement
  private readonly hint: HTMLElement
  private readonly device: HTMLElement

  /** @param changed What follows a change of either setting, at once (see the form rules: a setting is judged on what it does). */
  constructor(private readonly changed: () => void) {
    const button = document.createElement("button")
    button.type = "button"
    button.id = "viewing-button"
    button.innerHTML = PlayerIcons.VIEWING
    button.setAttribute("aria-haspopup", "true")
    button.setAttribute("aria-expanded", "false")
    button.setAttribute("aria-controls", "viewing-menu")
    button.addEventListener("click", () => this.toggle())
    this.button = button

    const panel = document.createElement("div")
    panel.id = "viewing-menu"
    panel.className = "viewing-menu"
    panel.setAttribute("role", "group")
    panel.hidden = true
    panel.innerHTML = `
      <label class="viewing-row"><input id="viewing-window" type="checkbox"/><span id="viewing-window-label"></span></label>
      <label class="viewing-row"><span id="viewing-shape-label"></span><select id="viewing-shape"><option value="flat"></option><option value="curved"></option></select></label>
      <label class="viewing-row"><span id="viewing-screen-label"></span><input id="viewing-screen" type="number" min="${Viewing.MIN_SCREEN_DEG}" max="${Viewing.MAX_SCREEN_DEG}" step="1"/> °</label>
      <p id="viewing-hint" class="viewing-note"></p>
      <p id="viewing-device" class="viewing-note" hidden></p>
    `
    this.panel = panel
    this.windowInput = panel.querySelector("#viewing-window")!
    this.windowLabel = panel.querySelector("#viewing-window-label")!
    this.screenInput = panel.querySelector("#viewing-screen")!
    this.screenLabel = panel.querySelector("#viewing-screen-label")!
    this.shapeInput = panel.querySelector("#viewing-shape")!
    this.shapeLabel = panel.querySelector("#viewing-shape-label")!
    this.hint = panel.querySelector("#viewing-hint")!
    this.device = panel.querySelector("#viewing-device")!
    this.windowInput.checked = ViewingPreferences.window
    this.screenInput.value = String(ViewingPreferences.screenDeg)
    this.shapeInput.value = ViewingPreferences.curved ? "curved" : "flat"
    this.syncScreenInput()
    this.windowInput.addEventListener("input", () => {
      ViewingPreferences.window = this.windowInput.checked
      this.syncScreenInput()
      this.changed()
    })
    this.shapeInput.addEventListener("input", () => {
      ViewingPreferences.curved = this.shapeInput.value === "curved"
      this.changed()
    })
    this.screenInput.addEventListener("input", () => {
      const deg = Number(this.screenInput.value)
      // A value on its way (a "5" before "50") is not said yet: the minimum is held when the field is left (see NumberFields.fit).
      if (!(deg >= Viewing.MIN_SCREEN_DEG && deg <= Viewing.MAX_SCREEN_DEG)) return
      ViewingPreferences.screenDeg = deg
      this.changed()
    })
  }

  set messages(messages: UfoMessages) {
    this.button.title = messages.viewing
    this.button.setAttribute("aria-label", messages.viewing)
    this.panel.setAttribute("aria-label", messages.viewing)
    this.windowLabel.textContent = messages.viewingWindow
    this.screenLabel.textContent = messages.viewingScreenDeg
    this.shapeLabel.textContent = messages.viewingScreen
    this.shapeInput.options[0].textContent = messages.viewingFlat
    this.shapeInput.options[1].textContent = messages.viewingCurved
    this.hint.textContent = messages.viewingHint
    this.device.textContent = messages.viewingDevice
  }

  /** Whether the recording on show can be looked at through a window: one seen with the eyes. Otherwise the settings stay as said, unused. */
  set applies(applies: boolean) {
    this.windowInput.disabled = !applies
    this.device.hidden = applies
    this.syncScreenInput()
  }

  get open(): boolean {
    return !this.panel.hidden
  }

  toggle(): void {
    if (this.open) this.close()
    else {
      this.panel.hidden = false
      this.button.setAttribute("aria-expanded", "true")
      NumberFields.fit(this.panel)
      document.addEventListener("pointerdown", this.handleDismiss, true)
      document.addEventListener("keydown", this.handleDismiss, true)
    }
  }

  close(): void {
    this.panel.hidden = true
    this.button.setAttribute("aria-expanded", "false")
    document.removeEventListener("pointerdown", this.handleDismiss, true)
    document.removeEventListener("keydown", this.handleDismiss, true)
  }

  /** The screen's shape and angle mean something only through a window. */
  private syncScreenInput(): void {
    this.screenInput.disabled = this.windowInput.disabled || !this.windowInput.checked
    this.shapeInput.disabled = this.screenInput.disabled
  }

  private readonly handleDismiss = (event: Event): void => {
    if (event instanceof KeyboardEvent) {
      // Closes the menu, and nothing more: the same key would otherwise take the player out of fullscreen too.
      if (event.key === "Escape") {
        event.stopPropagation()
        this.close()
      }
      return
    }
    if (!event.composedPath().some(node => node === this.panel || node === this.button)) this.close()
  }
}
