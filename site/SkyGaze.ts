import type { PageMeta } from "./SitePage.js"

/**
 * Which way each section of the site looks, in the panorama behind the head of its pages (scripts/site-sky, `.hero` in style.css).
 *
 * One sky all round, and a section is a direction in it: the menu goes from the west, where the Sun has just set, by the north, to the
 * east. Going from one to the next turns the head rather than changing the picture: the new page opens on the direction the last one
 * looked in, then turns to its own.
 *
 * The sky can be taken hold of too: the page's text goes with the finger, the next section's comes in beside it, and let go, the one
 * drawn in opens. What comes in is that section's own page, fetched when the head is reached for, without its scripts: a likeness, which
 * the page itself replaces once in place. The header and the outline stay where they are. The menu does the same for whoever cannot drag.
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
      var root = document.documentElement, key = "ufoathome-gaze", topKey = "ufoathome-top", own = root.style.getPropertyValue("--gaze")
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
      // Drawn in while scrolled a little, a section opens as far down as it was seen.
      function takeTop() {
        try {
          var top = sessionStorage.getItem(topKey)
          sessionStorage.removeItem(topKey)
          if (top && !location.hash) scrollTo({ top: +top, behavior: "instant" })
        } catch (e) {}
      }
      addEventListener("DOMContentLoaded", takeTop)
      addEventListener("pageshow", function (event) {
        if (event.persisted) { putBack(); turn() }
        try { sessionStorage.setItem(key, own) } catch (e) {}
      })
      // Straight to this language's copy, which the menu's address would only redirect to: a redirect in between ends the view transition.
      function inLanguage(address) {
        var file = /index_\\w+\\.html$/.exec(location.pathname)
        return file ? address + file[0] : address
      }
      addEventListener("click", function (event) {
        var link = event.target.closest && event.target.closest(".site-nav a, .brand")
        if (!link || event.defaultPrevented) return
        var address = link.getAttribute("href")
        link.setAttribute("href", inLanguage(address))
        setTimeout(function () { link.setAttribute("href", address) })
      })

      var drag = null, dragged = false, settling = null, last = sections.length - 1, beside = {}
      // The section next to this one, on the right (1) or on the left (-1): none past the ends of the menu.
      function next(way) {
        if (beside[way]) return beside[way]
        var here = own * last, at = way > 0 ? Math.floor(here) + 1 : Math.ceil(here) - 1, name = sections[at]
        var link = name === undefined ? null : document.querySelector('.site-nav a[href="' + (name ? "/" + name + "/" : "/") + '"]')
        var section = beside[way] = { link: link, gaze: at / last, layer: null }
        if (link) fetch(inLanguage(link.getAttribute("href"))).then(function (answer) { return answer.ok ? answer.text() : "" }).then(function (html) {
          var page = new DOMParser().parseFromString(html, "text/html"), main = page.querySelector("main"), footer = page.querySelector(".site-footer")
          if (!main) return
          main.querySelectorAll("script, dialog, .sky").forEach(function (element) { element.remove() })
          // Two boxes: one that stays and cuts, one that moves in it.
          var layer = document.createElement("div"), moving = layer.appendChild(document.createElement("div"))
          layer.className = "next-section"
          layer.inert = true
          layer.setAttribute("aria-hidden", "true")
          moving.append(main)
          if (footer) moving.append(footer)
          section.layer = layer
          if (drag && drag.moved) place(drag.by)
        }).catch(function () { delete beside[way] })
        return section
      }
      // Reached for, not yet drawn: the time the finger takes to move is the time they have to come.
      addEventListener("pointerover", function (event) {
        if (!settling && event.target.closest && event.target.closest(".hero") && document.querySelector(".hero .sky")) { next(1); next(-1) }
      })
      // Beside this page, on the same horizon, down to the bottom of the window and no further: the page keeps its length.
      function show(section) {
        var layer = section.layer
        if (layer.isConnected) return
        layer.classList.toggle("has-outline", document.body.classList.contains("has-outline"))
        layer.style.top = layer.style.height = "0"
        document.body.append(layer)
        var top = drag.hero.getBoundingClientRect().bottom - layer.querySelector(".hero").getBoundingClientRect().bottom
        layer.style.top = top + "px"
        layer.style.height = Math.max(0, scrollY + innerHeight - top) + "px"
      }
      // The text that far to the right (or left) of its place, the next one following it, and the sky turned in proportion.
      function place(by) {
        var held = drag || settling, way = by < 0 ? 1 : -1, section = next(way), other = beside[-way]
        held.by = by
        held.texts.forEach(function (text) { text.style.translate = by + "px" })
        if (other && other.layer) other.layer.remove()
        if (section.layer) {
          if (drag) show(section)
          section.layer.firstChild.style.translate = by + way * held.width + "px"
        }
        held.gaze = section.link ? held.from + (section.gaze - held.from) * Math.abs(by) / held.width : held.from
        held.sky.style.setProperty("--gaze", held.gaze)
      }
      function putBack() {
        if (settling) cancelAnimationFrame(settling.frame)
        drag = settling = null
        root.classList.remove("holding-sky", "sliding")
        document.querySelectorAll(".next-section").forEach(function (layer) { layer.remove() })
        document.querySelectorAll(".hero > *, main > *, .site-footer > *").forEach(function (text) { text.style.translate = "" })
        document.querySelectorAll(".sky").forEach(function (sky) { sky.style.removeProperty("--gaze") })
      }
      // Let go, the text slides the rest of the way, there or back.
      function settle(held, to, done) {
        var start = null, by = held.by, time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 120 + 200 * Math.abs(to - by) / held.width
        settling = held
        held.leaving = to !== 0
        function step(now) {
          if (start === null) start = now
          var part = time ? Math.min(1, (now - start) / time) : 1
          place(by + (to - by) * (1 - Math.pow(1 - part, 3)))
          if (part < 1) held.frame = requestAnimationFrame(step)
          else done()
        }
        held.frame = requestAnimationFrame(step)
      }
      addEventListener("pointerdown", function (event) {
        dragged = false
        if (drag) return release(null)
        if (settling && settling.leaving) return
        var hero = event.target.closest && event.target.closest(".hero"), sky = hero && hero.querySelector(".sky")
        if (!sky || !event.isPrimary || event.button) return
        var mouse = event.pointerType === "mouse"
        // A mouse on words selects them, or follows them; a finger from the very edge goes back to the last page.
        if (mouse ? event.target.closest("h1, p, a, button") : event.clientX < 24 || event.clientX > innerWidth - 24) return
        if (settling) putBack()
        drag = { hero: hero, sky: sky, id: event.pointerId, mouse: mouse, x: event.clientX, by: 0, moved: false, lastX: event.clientX, lastTime: event.timeStamp, speed: 0 }
      })
      function begin() {
        var picture = drag.sky.querySelector(".sky-air picture")
        drag.moved = true
        drag.width = root.clientWidth
        // Where the sky is now, which may be in the middle of a turn.
        drag.from = new DOMMatrix(getComputedStyle(picture).transform).m41 / (drag.sky.clientWidth - picture.offsetWidth)
        drag.texts = Array.from(document.querySelectorAll("body > main > :not(.hero), body > main > .hero > :not(.sky), body > .site-footer > *"))
        drag.hero.setPointerCapture(drag.id)
        root.classList.remove("turning")
        root.classList.add("holding-sky", "sliding")
      }
      addEventListener("pointermove", function (event) {
        if (!drag || event.pointerId !== drag.id) return
        var by = event.clientX - drag.x
        if (!drag.moved) {
          if (Math.abs(by) < 6) return
          begin()
        }
        var time = event.timeStamp - drag.lastTime
        if (time > 0) drag.speed = (event.clientX - drag.lastX) / time
        drag.lastX = event.clientX
        drag.lastTime = event.timeStamp
        // Nothing that way: it gives a little, and no more.
        if (!next(by < 0 ? 1 : -1).link) by /= 5
        place(Math.min(drag.width, Math.max(-drag.width, by)))
      })
      function release(event) {
        var held = drag
        if (!held || event && event.pointerId !== held.id) return
        drag = null
        root.classList.remove("holding-sky")
        if (!held.moved) return
        dragged = true
        var way = held.by < 0 ? 1 : -1, section = next(way)
        var flicked = event && event.timeStamp - held.lastTime < 80 && Math.abs(held.speed) > 0.4 && held.speed * held.by > 0
        var far = Math.abs(held.by) > Math.min(140, held.width / 4)
        if (!event || !section.link || !flicked && !far) return settle(held, 0, function () {
          putBack()
          turnFrom(String(held.from))
        })
        settle(held, -way * held.width, function () {
          try {
            sessionStorage.setItem(key, String(section.gaze))
            if (scrollY > 0) sessionStorage.setItem(topKey, String(scrollY))
          } catch (e) {}
          section.link.click()
        })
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
