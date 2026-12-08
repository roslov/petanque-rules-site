---
id: TICKET-006
title: "Fix duplicated search clear icon and add nested list CSS styling"
status: done
priority: P1
depends_on: []
assigned_to: dev-css-search-lists
branch: "ticket/TICKET-006-css-search-nested-lists"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-08T00:15:00Z"
updated_at: "2026-12-08T00:17:00Z"
---

# [TICKET-006] Fix duplicated search clear icon and add nested list CSS styling

## 1. Context & Problem Statement
Two visual/UI defects were reported in `styles/main.css`:
1. **Duplicated `×` in the search box**: `index.html` uses `<input id="search-input" class="search-input" type="search">` alongside a custom `<button id="search-clear" class="search-clear">`. Because `styles/main.css` does not suppress the native browser search cancel button (`::-webkit-search-cancel-button`, `::-webkit-search-decoration`, `::-ms-clear`), Chromium/WebKit/Safari browsers render a native `×` right next to the custom `#search-clear` button whenever text is entered.
2. **Nested list typography & indentation**: `styles/main.css` currently styles only flat `.article-body ul` / `.article-body ol` (`padding-left: 1.4rem; margin: 0 0 1rem;`) without dedicated rules for nested sub-lists (`.article-body li > ul`, `.article-body li > ol`, multi-level list markers, tighter sub-list spacing, and `.article-body li > p`). Nested lists in both single-language `.reader-view` and side-by-side `.compare-view` need clear visual hierarchy and readable indentation.

## 2. Scope
### In Scope
- Update `styles/main.css` to:
  - Suppress native browser search cancel/decoration controls on `.search-input` (`::-webkit-search-decoration`, `::-webkit-search-cancel-button`, `::-webkit-search-results-button`, `::-webkit-search-results-decoration`, `::-ms-clear`, `::-ms-reveal`) so only the accessible custom `#search-clear` button is displayed.
  - Add editorial nested list styling under `.article-body`:
    - Distinct nested markers (`disc` -> `circle` -> `square` for nested `ul`, and appropriate indentation for nested `ol`/`ul` inside `li`).
    - Tighter top/bottom spacing for nested `.article-body li > ul` and `.article-body li > ol` and proper spacing for `.article-body li > p`.
    - Clean alignment in both `.reader-view` and `.compare-card` across desktop and mobile viewports.
- Update `tests/verify_app.mjs` to add offline regression checks verifying:
  - `styles/main.css` suppresses native search cancel buttons on `.search-input` (e.g., `::-webkit-search-cancel-button`).
  - `styles/main.css` defines nested list styling rules under `.article-body` (e.g., `.article-body li > ul` / `.article-body li > ol` and nested marker styles).

### Out of Scope
- Markdown-to-HTML parsing and rules data regeneration (handled in `TICKET-005`).
- Changes to `scripts/fetch_rules.py`, `data/rules.json`, `data/rules-data.js`, `tests/verify_data.py`, `index.html`, or `js/app.js`.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given text is entered in `#search-input` (`<input type="search">`), when viewed in WebKit/Chromium/Safari/Edge browsers, then the native browser cancel button is hidden via CSS and only the single custom `#search-clear` button is visible.
- [ ] **AC-2**: Given an article body containing nested `<ul>` and `<ol>` lists inside `<li>` elements, when rendered in `.reader-view` or `.compare-view`, then sub-lists are visually indented with distinct nested markers and balanced vertical spacing.
- [ ] **AC-3**: Given `tests/verify_app.mjs`, when running `node --test tests/verify_app.mjs`, then the new CSS regression checks for search cancel suppression and nested list styling pass alongside all existing tests.
- [ ] **AC-4**: All project verification commands pass cleanly.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `styles/main.css`
  - `tests/verify_app.mjs`
- **Verification Commands**:
  - `python3 tests/verify_data.py && node --test tests/verify_app.mjs`
  - `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py && node --check data/rules-data.js && node --check data/ui-strings.js && node --check js/app.js`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08T00:15:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-08T00:15:30Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated DAG & exclusive file ownership; moved to `in-progress/` for `dev-css-search-nested-lists` on `ticket/TICKET-006-css-search-nested-lists`. |
| 2026-12-08T00:16:17Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Implemented search cancel suppression & nested list CSS + regression tests (`d9c954e`). |
| 2026-12-08T00:16:49Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | All ACs and offline verification commands passed. |
| 2026-12-08T00:17:00Z | `pm-manager -> done` | `DONE` | 0 | Merged `ticket/TICKET-006-css-search-nested-lists` into `main` and moved ticket to `done/`. |
