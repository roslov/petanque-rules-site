---
id: TICKET-004
title: "Add offline automated verification test suite and project README"
status: done
priority: P1
depends_on:
  - "TICKET-001"
  - "TICKET-002"
  - "TICKET-003"
assigned_to: dev-tests-readme
branch: "ticket/TICKET-004-tests-readme"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-07T23:38:00Z"
updated_at: "2026-12-07T23:48:00Z"
---

# [TICKET-004] Add offline automated verification test suite and project README

## 1. Context & Problem Statement
The project requires a self-contained, 100% offline automated verification suite (zero external network calls, zero third-party npm/pip packages) that validates:
1. Multilingual data integrity across `uk`, `en`, and `fr`.
2. JavaScript syntax and core application logic (routing/deep-linking, language switching, search/filtering, prev/next navigation, and 2-/3-language article comparison).
3. HTML/CSS structure and asset wiring.

It also needs a concise `README.md` explaining how to open/serve the static site with no build step, how to run the offline verification suite, and attributing the source rules to `https://github.com/roslov/petanque-rules`.

## 2. Scope
### In Scope
- `tests/verify_data.py`: Offline Python 3 test script (`unittest` or clear assertion runner) verifying:
  - `data/rules.json` exists, is valid JSON, has `meta.languages == ["uk", "en", "fr"]`, 7 sections, and 44 articles (`article-1`, `article-2`, `article-2a`, `article-3`..`article-43`).
  - Every section's `articleIds` maps to valid articles and collectively covers all 44 articles without duplicates.
  - Every article has non-empty `heading`, `title`, `html`, and `text` in `uk`, `en`, and `fr`, and contains no `<script` tags.
  - `data/rules-data.js` and `data/ui-strings.js` exist and pass syntax checks, and `ui-strings.js` has identical keys across `uk`, `en`, and `fr`.
- `tests/verify_app.mjs`: Offline Node.js test suite (using built-in `node:test` and `node:assert/strict`) verifying:
  - `index.html` references `styles/main.css`, `data/rules-data.js`, `data/ui-strings.js`, and `js/app.js`, has no external `http://` or `https://` `<script>`/`<link rel="stylesheet">` dependencies, and contains all required DOM hook IDs.
  - `styles/main.css` has balanced braces, `:root` variables, `@media` responsive rules, and `@media print` rules.
  - `js/app.js` pure functions (`parseHash`, `buildHash`, `filterArticles`, `getAdjacentArticleIds`, `normalizeCompareLangs`) handle happy paths and edge cases (invalid lang fallback, unknown article fallback, first/last article boundaries, empty/non-matching search queries, 2- and 3-language comparison normalization).
- `README.md`: Concise documentation covering project overview, zero-build usage (`index.html` or `python3 -m http.server`), features (navigation, UK/EN/FR switching, side-by-side comparison, search), offline test commands, and attribution to `roslov/petanque-rules`.

### Out of Scope
- Modifying `data/*`, `index.html`, `styles/main.css`, or `js/app.js`.
- Requiring Playwright, Puppeteer, Jest, or any external network access.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given `tests/verify_data.py`, when run via `python3 tests/verify_data.py`, then all data integrity checks pass offline with exit code 0.
- [ ] **AC-2**: Given `tests/verify_app.mjs`, when run via `node --test tests/verify_app.mjs`, then all HTML/CSS/JS logic tests pass offline with exit code 0.
- [ ] **AC-3**: Given `README.md`, when read, then it accurately documents zero-build usage, offline test commands, and attribution to `https://github.com/roslov/petanque-rules`.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `tests/verify_data.py`
  - `tests/verify_app.mjs`
  - `README.md`
- **Verification Commands**:
  - `python3 tests/verify_data.py`
  - `node --test tests/verify_app.mjs`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07T23:38:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-07T23:45:30Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Unblocked after `TICKET-003` merged to `main`; moved to `in-progress/` on branch `ticket/TICKET-004-tests-readme`. Note: upstream `roslov/petanque-rules` (`main`) has 6 sections and 45 articles (`article-1`, `article-2`, `article-2a`, `article-3`..`article-20`, `article-20a`, `article-21`..`article-43`) — verify against these actual counts. |
| 2026-12-07T23:47:44Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Verified commit `c1a3921` (`verify_data.py` 4/4, `verify_app.mjs` 7/7, `README.md`, lint). |
| 2026-12-07T23:48:00Z | `pm-manager -> done` | `DONE` | 0 | Merged `ticket/TICKET-004-tests-readme` into `main` and moved ticket to `done/`. All tickets complete. |
