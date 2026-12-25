import type { PageMeta } from "./SitePage.js"

/**
 * Which way each section of the site looks, in the panorama behind the head of its pages (scripts/site-sky, `.hero` in style.css).
 *
 * One sky all round, and a section is a direction in it: the menu goes from the west, where the Sun has just set, by the north, to the
 * east. Going from one to the next turns the head rather than changing the picture: the new page opens on the direction the last one
 * looked in, then turns to its own.
 *
 * The sky can be taken hold of too: it follows the finger, and let go it leads to the section it was drawn towards. The menu says the
 * same to whoever cannot drag.
 */
export class SkyGaze {

  /** In the order of the menu, from left to right. */
  private static readonly SECTIONS = ["", "play", "edit", "demos", "docs", "faq"]
  /** Where a page out of the menu looks: due north, half way. */
  private static readonly ELSEWHERE = 0.5

  /** The pictures themselves, put at the start of a page's head (see `.sky` in style.css). Decoded with the page, not after it. */
  static readonly PICTURES = `<div class="sky" aria-hidden="true">
  <div class="sky-air">${SkyGaze.picture("sky", 714)}</div>
  <div class="sky-sea">${SkyGaze.picture("sea", 168)}</div>
</div>`

  private static picture(part: string, height: number): string {
    return `<picture><source srcset="/sky/night-${part}.webp" media="(prefers-color-scheme: dark)"><img src="/sky/day-${part}.webp" width="5460" height="${height}" alt="" decoding="sync" fetchpriority="high"></picture>`
  }

  /** The content of a page, its head standing in the sky. */
  static behind(content: string): string {
    return content.replace(/<section class="band hero">/, match => match + SkyGaze.PICTURES)
  }

  /** Before the first paint, so that the sky is never seen jumping: hence inline, and not a module. What is remembered is a page that
   * was SHOWN: the copy in another language that only redirects never is. */
  static readonly SCRIPT = `  <script>
    (function () {
      var sections = ${JSON.stringify(SkyGaze.SECTIONS)}
      var root = document.documentElement, key = "ufoathome-gaze", own = root.style.getPropertyValue("--gaze")
      function turn() {
        var from
        try { from = sessionStorage.getItem(key) } catch (e) {}
        turnFrom(from)
      }
      function turnFrom(from) {
        root.classList.remove("turning")
        root.style.setProperty("--gaze", own)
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

      var drag = null, dragged = false
      addEventListener("pointerdown", function (event) {
        dragged = false
        if (drag) return release(null)
        var hero = event.target.closest && event.target.closest(".hero"), picture = hero && hero.querySelector(".sky-air picture")
        if (!picture || !event.isPrimary || event.button) return
        var mouse = event.pointerType === "mouse"
        // A mouse on words selects them, or follows them; a finger from the very edge goes back to the last page.
        if (mouse ? event.target.closest("h1, p, a, button") : event.clientX < 24 || event.clientX > innerWidth - 24) return
        var room = hero.clientWidth - picture.offsetWidth
        // Where the sky is now, which may be in the middle of a turn.
        var gaze = new DOMMatrix(getComputedStyle(picture).transform).m41 / room
        drag = { hero: hero, id: event.pointerId, mouse: mouse, x: event.clientX, room: room, from: gaze, gaze: gaze, moved: false, lastX: event.clientX, lastTime: event.timeStamp, speed: 0 }
      })
      addEventListener("pointermove", function (event) {
        if (!drag || event.pointerId !== drag.id) return
        var by = event.clientX - drag.x
        if (!drag.moved) {
          if (Math.abs(by) < 6) return
          drag.moved = true
          drag.hero.setPointerCapture(drag.id)
          root.classList.remove("turning")
          root.classList.add("holding-sky")
        }
        var time = event.timeStamp - drag.lastTime
        if (time > 0) drag.speed = (event.clientX - drag.lastX) / time
        drag.lastX = event.clientX
        drag.lastTime = event.timeStamp
        drag.gaze = Math.min(1, Math.max(0, drag.from + by / drag.room))
        root.style.setProperty("--gaze", drag.gaze)
      })
      function release(event) {
        var held = drag
        if (!held || event && event.pointerId !== held.id) return
        drag = null
        root.classList.remove("holding-sky")
        if (!held.moved) return
        dragged = true
        var by = held.lastX - held.x, flicked = event && event.timeStamp - held.lastTime < 80 && Math.abs(held.speed) > 0.4 && held.speed * by > 0
        var far = Math.abs(by) > Math.min(140, held.hero.clientWidth / 4)
        var link = event && (flicked || far) && towards(held.gaze, by < 0 ? 1 : -1)
        if (!link) return turnFrom(String(held.gaze))
        try { sessionStorage.setItem(key, String(held.gaze)) } catch (e) {}
        link.click()
      }
      // The section looked at when let go, or at least the next one that way.
      function towards(gaze, way) {
        var last = sections.length - 1, at = Math.round(gaze * last), here = own * last
        if ((at - here) * way <= 0) at = way > 0 ? Math.floor(here) + 1 : Math.ceil(here) - 1
        return sections[at] === undefined ? null : document.querySelector('.site-nav a[href="' + (sections[at] ? "/" + sections[at] + "/" : "/") + '"]')
      }
      addEventListener("pointerup", release)
      addEventListener("pointercancel", function (event) { if (drag && event.pointerId === drag.id) release(null) })
      addEventListener("selectstart", function (event) { if (drag && (drag.mouse || drag.moved)) event.preventDefault() })
      // The end of a drag is not a click on what it began on.
      addEventListener("click", function (event) {
        if (dragged && event.isTrusted) { event.preventDefault(); event.stopPropagation() }
        dragged = false
      }, true)
    })()
  </script>`

  /** The gaze of a page, from 0, one end of the panorama, to 1, the other. */
  static of(meta: PageMeta): string {
    const at = SkyGaze.SECTIONS.indexOf(meta.slug.split("/")[0])
    return String(at < 0 ? SkyGaze.ELSEWHERE : at / (SkyGaze.SECTIONS.length - 1))
  }
}
