---
id: TICKET-002
title: "Create semantic HTML5 shell and professional editorial CSS design system"
status: done
priority: P1
depends_on: []
assigned_to: dev-html-css
branch: "ticket/TICKET-002-html-css"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-07T23:38:00Z"
updated_at: "2026-12-07T23:42:00Z"
---

# [TICKET-002] Create semantic HTML5 shell and professional editorial CSS design system

## 1. Context & Problem Statement
The Petanque Rules Static Website requires a professional, web-designer quality, lightweight static frontend with zero pre-compilation (pure vanilla HTML5 and CSS3). It must support reading rules in a single language (`uk`, `en`, or `fr`), navigating via a structured Table of Contents sidebar and prev/next controls, searching/filtering articles, and comparing 2 or 3 language versions of any article side-by-side.

To allow parallel development with `TICKET-001` (data) and clean integration with `TICKET-003` (`js/app.js`), this ticket defines the exact semantic DOM structure, IDs, and `data-*` hooks.

## 2. Scope
### In Scope
- `index.html`:
  - Valid HTML5 document with `<meta charset="UTF-8">`, responsive viewport, inline SVG favicon (pétanque boule & cochonnet motif), and skip-to-content link (`#main-content`).
  - Loads `styles/main.css` and scripts in order: `data/rules-data.js`, `data/ui-strings.js`, `js/app.js` (with `defer` or at end of `<body>`).
  - Required DOM hooks for `js/app.js`:
    - Header: `#menu-toggle` (mobile TOC drawer button), `#site-title`, `#lang-switcher` (buttons with `data-lang="uk|en|fr"`), `#compare-toggle` (button to toggle article comparison mode).
    - Sidebar (`#sidebar`, `#sidebar-backdrop`, `#sidebar-close`): `#search-input`, `#search-clear`, `#search-status`, `#toc-nav` (container for sections & article links).
    - Main (`#main-content`):
      - `#article-header` (breadcrumb section label `#article-section-label`, `#copy-link-btn`, `#copy-feedback`).
      - `#compare-bar` (hidden unless compare mode is active; contains checkboxes/pills `[data-compare-lang="uk|en|fr"]` to pick 2 or 3 languages).
      - `#reader-view` (single-language article container).
      - `#compare-view` (multi-language side-by-side comparison grid, `data-columns="2"` or `"3"`).
      - `#article-pagination` (`#prev-article-btn`, `#next-article-btn`).
    - Footer: source attribution link to `https://github.com/roslov/petanque-rules` using `data-i18n="sourceAttribution"`.
- `styles/main.css`:
  - Refined editorial design system inspired by Provençal pétanque & classic rulebooks: warm alabaster paper background (`#FAF8F5`), crisp white card surfaces (`#FFFFFF`), deep slate ink (`#1E242B`), muted warm gray secondary text (`#5A626A`), terracotta/ochre primary accent (`#B84A27`), and subtle warm borders (`#E6E0D6`).
  - Clean system typography stack (editorial serif for article headings, crisp sans-serif for UI/body, tabular numerals for article numbers) with optimal reading measure (`68ch` in single-column mode).
  - Responsive layout: sticky 300px sidebar on desktop (`>= 960px`), slide-over drawer with backdrop on tablet/mobile.
  - Side-by-side comparison grid: 2-column and 3-column equal-width cards on desktop with distinct language badges (`UK`, `EN`, `FR`), gracefully stacking on narrow viewports.
  - Accessible `:focus-visible` outlines, smooth subtle transitions, active TOC indicator, search highlight styling (`mark`), and `@media print` rules.

### Out of Scope
- Writing `js/app.js`, `data/*`, or `tests/*`.
- Using external CDN CSS frameworks, icon fonts, or build tools.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given `index.html`, when inspected, then it references `styles/main.css`, `data/rules-data.js`, `data/ui-strings.js`, and `js/app.js` with relative paths and zero external CDN dependencies.
- [ ] **AC-2**: Given `index.html`, when parsed for required DOM hooks, then all IDs (`#menu-toggle`, `#lang-switcher`, `#compare-toggle`, `#sidebar`, `#search-input`, `#toc-nav`, `#compare-bar`, `#reader-view`, `#compare-view`, `#prev-article-btn`, `#next-article-btn`, `#copy-link-btn`) are present.
- [ ] **AC-3**: Given `styles/main.css`, when checked for balanced braces and responsive/print rules, then it contains zero syntax errors, defines CSS custom properties in `:root`, includes responsive `@media` breakpoints, and styles both `#reader-view` and `#compare-view`.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `index.html`
  - `styles/main.css`
- **Verification Commands**:
  - `python3 -c "html=open('index.html').read(); req=['styles/main.css','data/rules-data.js','data/ui-strings.js','js/app.js','id=\"toc-nav\"','id=\"reader-view\"','id=\"compare-view\"','id=\"lang-switcher\"','id=\"compare-toggle\"','id=\"search-input\"']; missing=[r for r in req if r not in html]; assert not missing, missing; print('HTML OK')"`
  - `python3 -c "css=open('styles/main.css').read(); assert css.count('{')==css.count('}') and ':root' in css and '@media' in css; print('CSS OK')"`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07T23:38:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-07T23:39:00Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated spec and DAG; moved to `in-progress/` on branch `ticket/TICKET-002-html-css`. |
| 2026-12-07T23:41:45Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Verified commit `f167fc3` (semantic HTML5 shell, editorial CSS, zero CDN). |
| 2026-12-07T23:42:00Z | `pm-manager -> done` | `DONE` | 0 | Merged `ticket/TICKET-002-html-css` into `main` (`2d10372`) and moved ticket to `done/`. |
