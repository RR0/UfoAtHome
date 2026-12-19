/** Shared case identity and item byline, editable only in the editor. */
export const caseInfoIcon = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="3.6" r="1.4" fill="currentColor"/><path d="M6 6.5h3v6h1.5V14h-4.5v-1.5H7.5V8H6Z" fill="currentColor"/></svg>`

export const caseRenderIcon = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8s2.4-4.3 6.5-4.3S14.5 8 14.5 8 12.1 12.3 8 12.3 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>`

export const caseHeaderCss = `
.case-identity { flex: 1 1 14em; min-width: 0; overflow-wrap: anywhere; }
.kicker-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
.kicker-line > .kicker { font: 600 12px/1.3 var(--tl-sans); letter-spacing: .12em; text-transform: uppercase; color: var(--glow-dim, var(--tl-glow)); }
.case-id { font: 500 12px/1.3 var(--mono, ui-monospace, monospace); color: var(--tl-ink-faint); letter-spacing: 0; text-transform: none; }
.case-identity > .editor-title, .crumb-title { font: 600 20px/1.3 var(--serif, var(--rr0-serif, Georgia, serif)); overflow-wrap: anywhere; }
.case-identity > .editor-title { margin-block: 2px 4px; }
.crumb-meta { display: flex; align-items: center; gap: 8px; min-width: 0; font: 400 15px/1.4 var(--tl-sans); overflow-wrap: anywhere; }
.crumb-meta > .kind-pill { flex: none; }
.case-summary { font: 400 15px/1.5 var(--tl-sans); overflow-wrap: anywhere; }
.case-summary[hidden] { display: none; }
`
