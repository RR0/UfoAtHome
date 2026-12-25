/**
 * Keeps a finger dragged over an element for that element, instead of letting it scroll the page as well.
 *
 * Said twice: `touch-action` is what stops the browser from claiming the gesture (and so from cancelling the pointer events of the
 * drag), and refusing the touch's moves is for the browsers that scroll all the same. Only moves are refused: a tap is still a click.
 */
export class TouchHold {
  private held = false
  private touchAction = ""

  constructor(private readonly element: HTMLElement) {
  }

  hold(): void {
    if (this.held) return
    this.held = true
    this.touchAction = this.element.style.touchAction
    this.element.style.touchAction = "none"
    this.element.addEventListener("touchmove", this.refuse, { passive: false })
  }

  /** Gives the finger back to the page. */
  release(): void {
    if (!this.held) return
    this.held = false
    this.element.style.touchAction = this.touchAction
    this.element.removeEventListener("touchmove", this.refuse)
  }

  private readonly refuse = (event: TouchEvent): void => {
    // Once the browser has begun to scroll, the move can no longer be refused, and trying is an error in its console.
    if (event.cancelable) event.preventDefault()
  }
}
