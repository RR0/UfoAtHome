import { HelpPopover } from "./HelpPopover.js"

/** Shared by the recording toolbar and the case save dialog. Help never toggles the checkbox. */
export class PlaybackOption {
  static readonly html = `<span id="playback-option">
    <label class="check"><input id="export-playback" type="checkbox" aria-describedby="export-playback-hint"/> <span id="label-export-playback"></span></label>
    <button id="export-playback-help" type="button" popovertarget="export-playback-hint" aria-labelledby="label-export-playback export-playback-help" aria-describedby="export-playback-hint">?</button>
    <span id="export-playback-hint" popover="auto"></span>
  </span>`

  static readonly css = `
#playback-option { display: inline-flex; gap: .45em; align-items: center; min-height: 38px; }
#playback-option[hidden] { display: none; }
#playback-option label { display: inline-flex; align-items: center; gap: .5em; }
#playback-option label:has(input:disabled) { color: var(--ink-dim); }
#export-playback-help { min-height: 0; min-width: 0; width: 1.45em; height: 1.45em; padding: 0; border: 1px solid currentColor; border-radius: 50%;
  color: var(--ink-dim); background: transparent; font-size: .85em; line-height: 1; cursor: help; anchor-name: --export-help; }
#export-playback-help:is(:hover, :focus-visible) { color: var(--ink); }
#export-playback-hint { position-anchor: --export-help; box-sizing: border-box; max-width: min(28em, 90vw); padding: .8em 1em;
  border-radius: 8px; background: #19212d; color: white; font: 400 .86rem/1.5 var(--sans, sans-serif); }
${HelpPopover.css("#export-playback-hint")}
`
}
