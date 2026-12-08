---
id: TICKET-005
title: "Fix nested list Markdown-to-HTML rendering and regenerate rules data"
status: done
priority: P1
depends_on: []
assigned_to: dev-nested-lists-parser
branch: "ticket/TICKET-005-nested-lists-parser"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-08T00:15:00Z"
updated_at: "2026-12-08T00:18:30Z"
---

# [TICKET-005] Fix nested list Markdown-to-HTML rendering and regenerate rules data

## 1. Context & Problem Statement
In `scripts/fetch_rules.py`, `markdown_to_html()` currently maintains only a single flat `list_type` / `list_items` buffer and ignores leading indentation on list markers (`^\s*[-*+]\s+` and `^\s*\d+[.)]\s+`). As a result:
- Nested sub-lists (e.g., indented `- ` bullets inside a numbered `1. ` list in `article-7`, `article-20a`, `article-36`) are flattened into sibling top-level `<ul>` blocks instead of being nested inside their parent `<li>`.
- Switching from `<ol>` to a nested `<ul>` and back flushes the `<ol>`, breaking list continuity and resetting item numbering back to `1.` on subsequent items.
- Indented continuation paragraphs under a list item split the list when separated by a blank line.

Regenerated `data/rules.json` and `data/rules-data.js` must accurately preserve nested `<ul>`/`<ol>` structure and ordered list numbering across all three languages (`uk`, `en`, `fr`).

## 2. Scope
### In Scope
- Update `markdown_to_html()` in `scripts/fetch_rules.py` using only the Python 3 standard library to:
  - Track list nesting depth by indentation level (stack of open lists), nesting child `<ul>`/`<ol>` elements inside the preceding parent `<li>`.
  - Preserve parent `<ol>` continuity when an item contains a nested sub-list or indented continuation paragraphs.
  - Preserve `<ol start="N">` if an ordered list explicitly starts at a number > 1 after an unindented interruption.
  - Keep HTML escaping, inline Markdown rendering (`render_inline_html`), blockquotes, and `html_to_plain_text()` intact.
- Run `python3 scripts/fetch_rules.py` to regenerate `data/rules.json` and `data/rules-data.js` from upstream `roslov/petanque-rules`.
- Add offline unit tests and data assertions in `tests/verify_data.py` covering:
  - Direct unit tests of `markdown_to_html()` for nested `ul` inside `ol`, nested `ol` inside `ul`, multi-level nested lists, continuation lines/paragraphs inside `li`, and `<ol>` numbering continuity.
  - Dataset integrity checks verifying that `data/rules.json` contains properly nested lists (e.g., `<li>...<ul>...</ul></li>` in `article-7`, `article-20a`, `article-36`) and balanced `<ul>`/`<ol>`/`<li>` tags across all 45 articles in `uk`, `en`, `fr`.

### Out of Scope
- CSS styling for nested lists or search input (handled in `TICKET-006`).
- Changes to `index.html`, `styles/main.css`, `js/app.js`, or `tests/verify_app.mjs`.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given Markdown with indented sub-lists (`ul` inside `ol`, `ol` inside `ul`, or nested `ul` inside `ul`), when `markdown_to_html()` converts it, then each sub-list is rendered inside its parent `<li>` element and the parent `<ol>` continues without resetting to `1`.
- [ ] **AC-2**: Given regenerated `data/rules.json` and `data/rules-data.js`, when inspecting articles with nested lists (such as `article-7`, `article-20a`, and `article-36`), then nested `<ul>`/`<ol>` elements appear inside parent `<li>` elements and all 45 articles across `uk`, `en`, and `fr` have balanced list tags and zero `<script` tags.
- [ ] **AC-3**: Given `tests/verify_data.py`, when running offline tests, then new unit tests for `markdown_to_html()` and nested list data assertions pass cleanly.
- [ ] **AC-4**: All project verification commands pass cleanly.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `scripts/fetch_rules.py`
  - `data/rules.json`
  - `data/rules-data.js`
  - `tests/verify_data.py`
- **Verification Commands**:
  - `python3 tests/verify_data.py && node --test tests/verify_app.mjs`
  - `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py && node --check data/rules-data.js && node --check data/ui-strings.js && node --check js/app.js`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08T00:15:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-08T00:15:30Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated DAG & exclusive file ownership; moved to `in-progress/` for `dev-nested-lists-parser` on `ticket/TICKET-005-nested-lists-parser`. |
| 2026-12-08T00:17:44Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Implemented indentation-aware nested list parser, regenerated rules data, and added unit/data tests (`4806eb9`). |
| 2026-12-08T00:18:07Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | All ACs and offline verification commands passed (11/11 Python tests). |
| 2026-12-08T00:18:30Z | `pm-manager -> done` | `DONE` | 0 | Merged `ticket/TICKET-005-nested-lists-parser` into `main` and moved ticket to `done/`. |
