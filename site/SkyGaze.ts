import type { PageMeta } from "./SitePage.js"

/**
 * Which way each section of the site looks, in the panorama behind the head of its pages (scripts/site-sky, `.hero` in style.css).
 *
 * One sky all round, and a section is a direction in it: the menu goes from the west, where the Sun has just set, by the north, to the
 * east. Going from one to the next turns the head rather than changing the picture: the new page opens on the direction the last one
 * looked in, then turns to its own.
 */
export class SkyGaze {

  /** In the order of the menu, from left to right. */
  private static readonly SECTIONS = ["", "play", "edit", "demos", "docs", "faq"]
  /** Where a page out of the menu looks: due north, half way. */
  private static readonly ELSEWHERE = 50

  /** Before the first paint, so that the sky is never seen jumping: hence inline, and not a module. What is remembered is a page that
   * was SHOWN: the copy in another language that only redirects never is. */
  static readonly SCRIPT = `  <script>
    (function () {
      var root = document.documentElement, key = "ufoathome-gaze", own = root.style.getPropertyValue("--gaze")
      function turn() {
        var from
        try { from = sessionStorage.getItem(key) } catch (e) {}
        root.classList.remove("turning")
        if (!from || from === own) return
        root.style.setProperty("--gaze-from", from)
        root.offsetWidth
        root.classList.add("turning")
      }
      turn()
      addEventListener("pageshow", function (event) {
        if (event.persisted) turn()
        try { sessionStorage.setItem(key, own) } catch (e) {}
      })
      // Straight to this language's copy, which the menu's address would only redirect to: a redirect in between ends the view transition.
      addEventListener("click", function (event) {
        var link = event.target.closest && event.target.closest(".site-nav a, .brand")
        var file = /index_\\w+\\.html$/.exec(location.pathname)
        if (!link || !file || event.defaultPrevented) return
        var address = link.getAttribute("href")
        link.setAttribute("href", address + file[0])
        setTimeout(function () { link.setAttribute("href", address) })
      })
    })()
  </script>`

  /** The gaze of a page, as the share of the panorama's width CSS places a background by. */
  static of(meta: PageMeta): string {
    const at = SkyGaze.SECTIONS.indexOf(meta.slug.split("/")[0])
    return `${at < 0 ? SkyGaze.ELSEWHERE : at * 100 / (SkyGaze.SECTIONS.length - 1)}%`
  }
}
