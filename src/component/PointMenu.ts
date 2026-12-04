/**
 * A menu opened where the pointer was (a context menu), always whole on screen: a popover, in the top layer above everything of the page,
 * anchored to that point and flipped to the other side of it, up or left or both, where it would leave the viewport at the edge of a page,
 * of the picture, or of a window. Its flyouts (`.submenu` under a `.submenu-trigger`) are anchored to their line the same way, on its right,
 * or on its left where there is no room.
 *
 * Where the browser cannot anchor, the menu is placed at the point as before, and the flyout beside its line.
 *
 * The menu's `hidden` attribute stays what says it is open, for what reads it (Escape, an outside click).
 */
export class PointMenu {
  /** Whether the browser places an element against an anchor of another, and tries the other sides when it does not fit. */
  static readonly ANCHORED = typeof CSS !== "undefined" && CSS.supports?.("position-area: bottom span-right") === true

  static readonly CSS = `
/* The point a context menu is opened at, which it is anchored to (see PointMenu). */
.menu-point { position: fixed; width: 0; height: 0; pointer-events: none; anchor-name: --menu-point; }
/* Not where a popover goes by itself (the middle of the page): at the point, by its left and top where the browser cannot anchor. */
.point-menu:popover-open { inset: auto; margin: 0; overflow: visible; }
@supports (position-area: bottom span-right) {
  .point-menu:popover-open {
    position-anchor: --menu-point; position-area: bottom span-right;
    position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
  }
  /* Each submenu at its own trigger: a menu has several. */
  .point-menu .submenu-trigger { anchor-name: --submenu-trigger; anchor-scope: --submenu-trigger; }
  .point-menu .submenu {
    position: fixed; inset: auto; margin: 0;
    position-anchor: --submenu-trigger; position-area: right span-bottom;
    position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
  }
}
`

  /** Opens `menu` at the viewport point (`clientX`, `clientY`), which `point` (a `.menu-point`) is moved to. */
  static open(menu: HTMLElement, point: HTMLElement, clientX: number, clientY: number): void {
    point.style.left = `${clientX}px`
    point.style.top = `${clientY}px`
    if (PointMenu.ANCHORED) {
      menu.style.left = ""
      menu.style.top = ""
    } else {
      menu.style.left = `${clientX}px`
      menu.style.top = `${clientY}px`
    }
    menu.hidden = false
    if (!PointMenu.isShown(menu)) menu.showPopover?.()
  }

  static close(menu: HTMLElement): void {
    menu.hidden = true
    if (PointMenu.isShown(menu)) menu.hidePopover()
  }

  /** Whether `menu` is in the top layer. A page without popovers (jsdom) never puts it there. */
  private static isShown(menu: HTMLElement): boolean {
    try {
      return menu.matches(":popover-open")
    } catch {
      return false
    }
  }
}
