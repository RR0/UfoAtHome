import type { QuestionnaireImage, QuestionnaireTemplate, QuestionnaireTemplateField } from "../engine/questionnaire/QuestionnaireTemplate.js"
import { QuestionnaireTemplates } from "../engine/questionnaire/QuestionnaireTemplate.js"
import type { InterviewAttachment, InterviewJson } from "../engine/persistence/interviewJson.js"
import { InterviewFile } from "../engine/persistence/interviewJson.js"
import { InterviewAttachments } from "../engine/persistence/InterviewAttachments.js"
import { register as registerInputFile, type InputFileElement, type InputFileMessages, type InputFilePick } from "./InputFileElement.js"

/** The words of the form (see InterviewMessages.questionnaire). */
export interface QuestionnaireFormMessages {
  /** Before the questions: what the form is, `{title}` of the questionnaire. */
  intro: string
  /** Under it, linked to the questionnaire's own file: `{publisher}`. */
  source: string
  /** The heading of the questions the interview asks that its questionnaire does not. */
  other: string
  /** Said of a field the questionnaire asks of every witness. */
  required: string
  /**
   * How a date or a time is said, before its field, which swaps them: `precise` (a picker), `imprecise` (the witness's own words: "around 9 pm"); the
   * tooltip of each says what the other is for.
   */
  precise: string
  imprecise: string
  preciseHint: string
  impreciseHint: string
  /** What an imprecise date, or time, may read. */
  impreciseDate: string
  impreciseTime: string
  /** The same for a number or a direction (see QuestionnaireFieldKind): the tooltips of each way, and what its words may read. */
  preciseValueHint: string
  impreciseValueHint: string
  impreciseNumber: string
  impreciseAzimuth: string
  /** The cardinal points of a direction's list, from the north clockwise, every 45°; what the list shows before one is picked. */
  points: string[]
  noPoint: string
  /** Before the answer of a choice that none of its choices says (see QuestionnaireTemplateField.other). */
  otherChoice: string
  /**
   * Under a confidential question (see QuestionnaireTemplateField.confidential): sealed for its recipient `{name}`; an answer sealed already, which
   * cannot be shown again and another replaces; no recipient to seal it for, so that it is kept in no file.
   */
  confidentialSealed: string
  confidentialSealedBefore: string
  confidentialNowhere: string
  /** How many questions of a section are answered: `{n}` of `{total}`. */
  sectionAnswered: string
  /** Before the picker of a files question: what it adds. */
  addFile: string
  /** The tooltip of the button that takes a file out of the answer: `{name}`. */
  removeFile: string
}

/**
 * Where the files a witness gives are kept (see QuestionnaireForm.show): a file of theirs made a file of the interview, kept in the page until the case
 * is saved; and where one of the interview's files is shown from.
 */
export interface QuestionnaireFormFiles {
  add(file: File): InterviewAttachment
  shown(file: InterviewAttachment): string
  /** The picker's words. */
  messages: InputFileMessages
}

/**
 * A questionnaire as a form to fill in: its sections and their questions, each answered in a field of the kind it asks (a line, a text, a date, a
 * time, one of several choices, a mark on a scale), the answers being the witness's turns of its interview (see QuestionnaireTemplates.answer).
 * Questions the interview has that the questionnaire does not (one imported from another) come last, as text. Draws, and says what was typed.
 */
export class QuestionnaireForm {

  private json?: InterviewJson
  private recalled: (field: string) => string | undefined = () => undefined
  private files?: QuestionnaireFormFiles

  /** @param gave Says the files now given in answer to a files question: all of them, after one is added or taken out. */
  constructor(private readonly container: HTMLElement, private readonly answered: (field: string, answer: string, question: string) => void,
    private readonly gave: (field: string, files: InterviewAttachment[], question: string) => void = () => undefined) {
  }

  /**
   * `recalled` gives a confidential answer typed in this page, which no file holds in clear: once the page is reloaded, a sealed answer cannot be
   * shown again.
   */
  show(template: QuestionnaireTemplate, json: InterviewJson | undefined, messages: QuestionnaireFormMessages, language: string, readonly: boolean,
    recalled: (field: string) => string | undefined = () => undefined, files?: QuestionnaireFormFiles): void {
    this.json = json
    this.recalled = recalled
    this.files = files
    const text = (said: Parameters<typeof QuestionnaireTemplates.text>[0]) => QuestionnaireTemplates.text(said, language)
    const parts: Node[] = []
    // The questionnaire's own words to the witness, else what the form is.
    const said = template.intro ? text(template.intro) : messages.intro.replace("{title}", text(template.title))
    for (const paragraph of said.split(/\n\s*\n/)) {
      const intro = document.createElement("p")
      intro.className = "form-intro"
      intro.textContent = paragraph.trim()
      parts.push(intro)
    }
    if (template.source?.url) {
      const source = document.createElement("p")
      source.className = "form-source"
      const link = document.createElement("a")
      link.href = template.source.url
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      link.textContent = messages.source.replace("{publisher}", template.source.publisher ?? template.source.title ?? template.source.url)
      source.append(link)
      parts.push(source)
    }
    const known = new Set(QuestionnaireTemplates.fields(template).map(field => field.id))
    for (const section of template.sections) parts.push(this.section(text(section.title), section.number, section.intro ? text(section.intro) : undefined, section.fields, json, messages, language, readonly, section.images))
    // What the interview asks besides: its own questions, kept and answerable as text.
    const others = (json?.segments ?? [])
      .filter(segment => segment.field !== undefined && !known.has(segment.field) && json!.speakers[segment.speaker]?.role !== "witness")
      .map((segment): QuestionnaireTemplateField => ({ id: segment.field!, question: InterviewFile.plain(segment.text ?? segment.field!), kind: "long", required: false }))
    if (others.length > 0) parts.push(this.section(messages.other, undefined, undefined, others, json, messages, language, readonly))
    this.container.replaceChildren(...parts)
    this.messages = messages
    // A section answered already stays as it is shown; one that becomes so is closed (see place).
    this.complete = new WeakSet([...this.container.querySelectorAll<HTMLElement>(".form-section")].filter(QuestionnaireForm.isComplete))
    this.place()
  }

  private messages?: QuestionnaireFormMessages
  /** The sections whose every question has an answer, as last seen. */
  private complete = new WeakSet<HTMLElement>()

  /** Says how much of each section is answered; a section whose last question has just been answered is closed. */
  private place(): void {
    const messages = this.messages
    if (!messages) return
    for (const section of this.container.querySelectorAll<HTMLDetailsElement>("details.form-section")) {
      const fields = [...section.querySelectorAll<HTMLElement>(".form-field")]
      const answered = fields.filter(QuestionnaireForm.isAnswered).length
      const count = section.querySelector<HTMLElement>(".form-section-count")
      if (count) count.textContent = messages.sectionAnswered.replace("{n}", String(answered)).replace("{total}", String(fields.length))
      if (answered < fields.length) this.complete.delete(section)
      else if (!this.complete.has(section)) {
        this.complete.add(section)
        section.open = false
      }
    }
  }

  /** Whether every question of a section has an answer. */
  private static isComplete(section: HTMLElement): boolean {
    return [...section.querySelectorAll<HTMLElement>(".form-field")].every(QuestionnaireForm.isAnswered)
  }

  /** Whether a question shows an answer: something typed, ticked or given. */
  private static isAnswered(row: HTMLElement): boolean {
    if (row.querySelector(".form-file-list li")) return true
    if (row.querySelector("input:checked")) return true
    return [...row.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=url])")]
      .some(input => input.value.trim() !== "")
  }

  private section(title: string, number: string | undefined, intro: string | undefined, fields: QuestionnaireTemplateField[], json: InterviewJson | undefined, messages: QuestionnaireFormMessages, language: string, readonly: boolean,
    images?: QuestionnaireImage[]): HTMLElement {
    // Closed until it is gone into, so that the whole questionnaire reads as its sections, each saying how much of it is answered.
    const set = document.createElement("details")
    set.className = "form-section"
    const summary = document.createElement("summary")
    const named = document.createElement("span")
    named.className = "form-section-title"
    named.textContent = number ? `${number}. ${title}` : title
    const count = document.createElement("span")
    count.className = "form-section-count"
    summary.append(named, count)
    set.append(summary)
    set.addEventListener("change", () => this.place())
    for (const paragraph of intro?.split(/\n\s*\n/) ?? []) {
      const p = document.createElement("p")
      p.className = "form-section-intro"
      p.textContent = paragraph.trim()
      set.append(p)
    }
    if (images) set.append(...QuestionnaireForm.figures(images, language))
    for (const field of fields) {
      const value = field.confidential ? this.recalled(field.id) ?? "" : json ? QuestionnaireTemplates.answerOf(json, field.id) ?? "" : ""
      set.append(this.field(field, value, messages, language, readonly))
    }
    return set
  }

  private field(field: QuestionnaireTemplateField, value: string, messages: QuestionnaireFormMessages, language: string, readonly: boolean): HTMLElement {
    const question = QuestionnaireTemplates.text(field.question, language)
    const row = document.createElement("div")
    row.className = "form-field"
    row.dataset.field = field.id
    const label = document.createElement("label")
    const id = `form-${field.id.replace(/[^A-Za-z0-9_-]/g, "_")}`
    label.htmlFor = id
    const number = /^[A-Za-z]?\d/.test(field.id) ? `${field.id}. ` : ""
    label.textContent = `${number}${question}`
    if (field.required !== false) {
      const mark = document.createElement("span")
      mark.className = "required"
      mark.textContent = " *"
      mark.title = messages.required
      label.append(mark)
    }
    row.append(label)
    if (field.hint) {
      const hint = document.createElement("p")
      hint.className = "form-hint"
      hint.textContent = QuestionnaireTemplates.text(field.hint, language)
      row.append(hint)
    }
    if (field.images) row.append(...QuestionnaireForm.figures(field.images, language))
    if (field.confidential) row.append(this.confidentialNote(field, value, messages, language))
    const say = (answer: string) => this.answered(field.id, answer, question)
    const kind = field.kind ?? "long"
    if (kind === "files") {
      row.append(this.attached(field, id, question, messages, readonly))
      return row
    }
    if ((kind === "choice" || kind === "scale") && field.choices) {
      const choices = document.createElement("div")
      choices.className = `form-choices ${kind}`
      choices.id = id
      const multiple = kind === "choice" && field.multiple === true
      choices.setAttribute("role", multiple ? "group" : "radiogroup")
      const ticked = multiple ? value.split(";").map(part => part.trim()) : [value.trim()]
      for (const choice of field.choices) {
        const option = document.createElement("label")
        const input = document.createElement("input")
        input.type = multiple ? "checkbox" : "radio"
        input.name = id
        input.value = choice.value
        input.checked = ticked.includes(choice.value)
        input.disabled = readonly
        input.addEventListener("change", () => {
          if (multiple) say([...choices.querySelectorAll<HTMLInputElement>("input:checked")].map(box => box.value).join("; "))
          else if (input.checked) say(choice.value)
        })
        option.append(input, ` ${QuestionnaireTemplates.text(choice.label, language)}`)
        choices.append(option)
      }
      if (kind === "choice" && !multiple && field.other) choices.append(this.otherChoice(choices, id, value, field, messages, readonly, say))
      row.append(choices)
      return row
    }
    if (kind === "number" || kind === "azimuth") {
      row.append(this.measured(field, id, value, messages, label, readonly, say))
      return row
    }
    const input = kind === "long" ? document.createElement("textarea") : document.createElement("input")
    input.id = id
    input.value = value
    input.disabled = readonly
    input.addEventListener("change", () => say(input.value))
    if (input instanceof HTMLInputElement && (kind === "date" || kind === "time")) row.append(this.when(input, kind, value, messages, label))
    else row.append(input)
    return row
  }

  /**
   * A date or a time, always offered two ways, as the editor offers the date of a case: `precise`, the browser's picker, which writes it as ISO; or
   * `imprecise`, in the witness's own words ("around 9 pm", "early July"), which a precise picker would force into a figure they never gave. Opens
   * on the way its answer is in. The link that says which, before the field, swaps them; the answer stays until it is changed.
   */
  private when(input: HTMLInputElement, kind: "date" | "time", value: string, messages: QuestionnaireFormMessages, label: HTMLLabelElement): HTMLElement {
    const iso = kind === "date" ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{2}:\d{2}(:\d{2})?$/
    const box = document.createElement("div")
    box.className = "form-when"
    const mode = document.createElement("button")
    mode.type = "button"
    mode.className = "form-when-mode"
    mode.disabled = input.disabled
    const show = (precise: boolean) => {
      const typed = input.value
      input.type = precise ? kind : "text"
      if (kind === "time") input.step = precise ? "1" : ""
      input.placeholder = precise ? "" : kind === "date" ? messages.impreciseDate : messages.impreciseTime
      // A picker cannot show words: what was said stays the answer, out of sight, until a figure is picked.
      input.value = precise && !iso.test(typed) ? "" : typed
      if (!precise && typed === "" && value !== "") input.value = value
      box.dataset.mode = precise ? "precise" : "imprecise"
      mode.textContent = precise ? messages.precise : messages.imprecise
      mode.title = precise ? messages.preciseHint : messages.impreciseHint
    }
    mode.addEventListener("click", () => show(box.dataset.mode !== "precise"))
    show(value === "" || iso.test(value.trim()))
    label.append(" ", mode)
    box.append(input)
    return box
  }

  /**
   * The last of a choice's options, for an answer none of its choices says: ticked, its words are the answer. An answer read that is none of the
   * choices opens on it.
   */
  private otherChoice(choices: HTMLElement, id: string, value: string, field: QuestionnaireTemplateField, messages: QuestionnaireFormMessages,
    readonly: boolean, say: (answer: string) => void): HTMLElement {
    const option = document.createElement("label")
    option.className = "form-choice-other"
    const tick = document.createElement("input")
    tick.type = "radio"
    tick.name = id
    tick.value = ""
    tick.disabled = readonly
    const words = document.createElement("input")
    words.type = "text"
    words.id = `${id}-other`
    words.disabled = readonly
    const known = value.trim() === "" || field.choices!.some(choice => choice.value === value.trim())
    tick.checked = !known
    words.value = known ? "" : value
    tick.addEventListener("change", () => {
      if (!tick.checked) return
      words.focus()
      if (words.value.trim() !== "") say(words.value)
    })
    words.addEventListener("input", () => {
      tick.checked = true
    })
    words.addEventListener("change", () => say(words.value))
    // Another choice ticked forgets the words: they were the answer only while this one was.
    choices.addEventListener("change", event => {
      if (event.target !== tick && event.target !== words && (event.target as HTMLInputElement).checked) words.value = ""
    })
    option.append(tick, ` ${messages.otherChoice} `, words)
    return option
  }

  /**
   * A number or a direction (see QuestionnaireFieldKind), offered two ways as a date is: `precise`, a field that takes only a number between the field's
   * bounds (and, for a direction, a list of the cardinal points, which sets its azimuth); or `imprecise`, the witness's own words, for an answer said
   * against the landscape ("twice as high as the steeple"). Opens on the way its answer is in. A number is written with its unit ("20°"); a point with
   * its azimuth ("Sud-Ouest (225°)"), so that whoever reads the answer, in any language, reads the same direction.
   */
  private measured(field: QuestionnaireTemplateField, id: string, value: string, messages: QuestionnaireFormMessages, label: HTMLLabelElement,
    readonly: boolean, say: (answer: string) => void): HTMLElement {
    const azimuth = field.kind === "azimuth"
    const unit = azimuth ? "°" : field.unit ?? ""
    const box = document.createElement("div")
    box.className = "form-when form-measure"
    const mode = document.createElement("button")
    mode.type = "button"
    mode.className = "form-when-mode"
    mode.disabled = readonly
    const precise = document.createElement("span")
    precise.className = "form-measure-precise"
    const number = document.createElement("input")
    number.type = "number"
    number.id = id
    number.disabled = readonly
    number.step = String(field.step ?? 1)
    const min = azimuth ? 0 : field.min
    const max = azimuth ? 359 : field.max
    if (min !== undefined) number.min = String(min)
    if (max !== undefined) number.max = String(max)
    const words = document.createElement("input")
    words.type = "text"
    words.id = `${id}-words`
    words.disabled = readonly
    words.placeholder = azimuth ? messages.impreciseAzimuth : messages.impreciseNumber
    const point = document.createElement("select")
    point.id = `${id}-point`
    point.disabled = readonly
    point.append(new Option(messages.noPoint, ""), ...messages.points.map((name, index) => new Option(name, String(index * 45))))
    const unitMark = document.createElement("span")
    unitMark.className = "form-measure-unit"
    unitMark.textContent = unit
    if (azimuth) precise.append(point)
    precise.append(number)
    if (unit) precise.append(unitMark)
    // What was said, read back: a number (with its unit, or a point's azimuth in brackets), else words.
    const figure = /^\s*(?:([^()]*?)\s*\()?\s*(-?\d+(?:[.,]\d+)?)\s*(?:°|[^\d\s()]*)?\s*\)?\s*$/.exec(value)
    const read = figure ? Number(figure[2].replace(",", ".")) : undefined
    const readable = read !== undefined && (min === undefined || read >= min) && (max === undefined || read <= max)
    if (readable) number.value = String(read)
    else words.value = value
    const pointOf = (degrees: number) => azimuth && Number.isInteger(degrees / 45) && degrees < 360 ? String(degrees) : ""
    if (readable) point.value = pointOf(read!)
    const answer = () => {
      if (number.value === "") return ""
      const degrees = Number(number.value)
      const named = point.value !== "" ? messages.points[Number(point.value) / 45] : undefined
      return named ? `${named} (${degrees}${unit})` : `${degrees}${unit}`
    }
    point.addEventListener("change", () => {
      number.value = point.value
      say(answer())
    })
    number.addEventListener("change", () => {
      // A number out of its bounds, or not one, is said to be so, and is no answer.
      if (!number.checkValidity()) {
        number.reportValidity()
        return
      }
      point.value = number.value === "" ? "" : pointOf(Number(number.value))
      say(answer())
    })
    words.addEventListener("change", () => say(words.value))
    const show = (isPrecise: boolean) => {
      precise.hidden = !isPrecise
      words.hidden = isPrecise
      box.dataset.mode = isPrecise ? "precise" : "imprecise"
      mode.textContent = isPrecise ? messages.precise : messages.imprecise
      mode.title = isPrecise ? messages.preciseValueHint : messages.impreciseValueHint
      label.htmlFor = isPrecise ? (azimuth ? point.id : number.id) : words.id
    }
    mode.addEventListener("click", () => show(box.dataset.mode !== "precise"))
    show(value.trim() === "" || readable)
    label.append(" ", mode)
    box.append(precise, words)
    return box
  }

  /**
   * A question answered by files (a map, a sketch, a photo drawn over): those given, each shown (a picture as a picture) with what takes it out, and a
   * picker that adds others, from the witness's disk or from an address.
   */
  private attached(field: QuestionnaireTemplateField, id: string, question: string, messages: QuestionnaireFormMessages, readonly: boolean): HTMLElement {
    const box = document.createElement("div")
    box.className = "form-files"
    const given = this.json ? [...QuestionnaireTemplates.filesOf(this.json, field.id)] : []
    const list = document.createElement("ul")
    list.className = "form-file-list"
    const draw = () => {
      list.replaceChildren(...given.map((file, index) => {
        const item = document.createElement("li")
        const name = QuestionnaireTemplates.fileName(file)
        const where = this.files?.shown(file) ?? file.src
        const link = document.createElement("a")
        link.href = where
        link.target = "_blank"
        link.rel = "noopener noreferrer"
        if (InterviewAttachments.isImage(file)) {
          const img = document.createElement("img")
          img.src = where
          img.alt = name
          img.loading = "lazy"
          link.append(img)
        }
        link.append(name)
        item.append(link)
        if (!readonly) {
          const remove = document.createElement("button")
          remove.type = "button"
          remove.className = "form-file-remove"
          remove.textContent = "×"
          remove.title = messages.removeFile.replace("{name}", name)
          remove.setAttribute("aria-label", remove.title)
          remove.addEventListener("click", () => {
            given.splice(index, 1)
            draw()
            this.gave(field.id, [...given], question)
            this.place()
          })
          item.append(remove)
        }
        return item
      }))
      list.hidden = given.length === 0
    }
    draw()
    box.append(list)
    if (readonly || !this.files) return box
    registerInputFile()
    const add = document.createElement("label")
    add.className = "form-file-add"
    const picker = document.createElement("rr0-input-file") as InputFileElement
    picker.setAttribute("name", id)
    picker.setAttribute("multiple", "")
    picker.setAttribute("no-button", "")
    if (field.accept) picker.setAttribute("accept", field.accept)
    picker.build()
    picker.messages = this.files.messages
    const files = this.files
    picker.addEventListener("filepick", event => {
      const pick = (event as CustomEvent<InputFilePick>).detail
      if (pick.url !== undefined) {
        if (pick.url.trim() === "") return
        given.push({ src: pick.url.trim() })
        picker.url = ""
      } else for (const file of pick.files ?? [pick.file]) given.push(files.add(file))
      draw()
      this.gave(field.id, [...given], question)
      this.place()
    })
    add.append(`${messages.addFile} `, picker)
    box.append(add)
    return box
  }

  /** What becomes of a confidential answer: sealed for the recipient the interview names, or kept nowhere. */
  private confidentialNote(field: QuestionnaireTemplateField, value: string, messages: QuestionnaireFormMessages, language: string): HTMLElement {
    const note = document.createElement("p")
    note.className = "form-confidential"
    const recipient = this.json?.questionnaire?.recipient
    const sealedBefore = value === "" && this.json?.segments.some(segment => segment.field === field.id && segment.redacted?.sealed !== undefined)
    if (recipient) {
      const name = QuestionnaireTemplates.text(recipient.name, language)
      note.textContent = (sealedBefore ? messages.confidentialSealedBefore : messages.confidentialSealed).replace("{name}", name)
    } else {
      note.textContent = messages.confidentialNowhere
      note.classList.add("nowhere")
    }
    return note
  }

  /** The pictures of a question or a section, each with what it shows for whoever cannot see it, and its caption. */
  private static figures(images: QuestionnaireImage[], language: string): HTMLElement[] {
    return images.map(image => {
      const figure = document.createElement("figure")
      figure.className = "form-figure"
      const img = document.createElement("img")
      img.src = image.src
      img.alt = QuestionnaireTemplates.text(image.alt, language)
      img.loading = "lazy"
      figure.append(img)
      if (image.caption) {
        const caption = document.createElement("figcaption")
        caption.textContent = QuestionnaireTemplates.text(image.caption, language)
        figure.append(caption)
      }
      return figure
    })
  }
}
