---
id: TICKET-010
title: "Deduplicate article titles in reader and compare views"
status: done
priority: P1
depends_on: []
assigned_to: dev-article-eyebrow
branch: "ticket/TICKET-010-deduplicate-article-titles"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-08T09:31:00Z"
updated_at: "2026-12-08T09:34:20Z"
---

# [TICKET-010] Deduplicate article titles in reader and compare views

## 1. Context & Problem Statement
In `js/app.js`, `renderArticle()` currently renders `content.heading` inside `.article-eyebrow` and `content.title` inside `<h1 class="article-title">` (in `#reader-view`) and `<h2 class="compare-card-title">` (in `#compare-view`).

Because every numbered article in `data/rules.json` / `data/rules-data.js` already embeds the article title in `heading` after the article label and period (for example, `uk` `article-1` has `heading: "Стаття 1. Склад команд і мета гри"` and `title: "Склад команд і мета гри"`), the UI currently displays duplicated titles:
- Current: `Стаття 1. Склад команд і мета гри` followed by `Склад команд і мета гри`
- Desired: `Стаття 1` followed by `Склад команд і мета гри`

Edge cases documented in `docs/specs/deduplicate-article-titles.md`:
- Suffix articles such as `article-2a` / `article-20a` (`Стаття 2а`, `Article 2a`, `Article 2 bis`, `Стаття 20а`, `Article 20a`, `Article 20 bis`).
- French headings with a trailing period (`article-24`, `article-25`, `article-43`) where `heading` ends with `.` while `title` does not.
- The non-numbered special entry `sources` (`section-7`, `number: "§"`), whose `heading` (`"Джерела"` / `"Sources"`) and `title` (`"Джерела та затвердження правил"` / `"Sources & Ratification"` / `"Sources et validation"`) are distinct and must remain unchanged.

## 2. Scope
### In Scope
- `js/app.js`:
  - Add and export a pure helper function (e.g., `getArticleEyebrow(content)`) on `PETANQUE_APP` and `module.exports` that derives the deduplicated `.article-eyebrow` label from an article's localized `content` (`heading` and `title`).
  - Use the helper in `renderArticle()` for both `#reader-view` and `#compare-view`.
- `tests/verify_app.mjs`:
  - Add offline unit tests covering the exported eyebrow helper across all 46 articles in `uk`, `en`, and `fr`, including `article-1`, `article-2a`, `article-20a`, `article-24` (French trailing period), `sources`, and invalid/empty inputs (`null`, `undefined`, `{}`).

### Out of Scope
- Modifying `data/rules.json`, `data/rules-data.js`, or `scripts/fetch_rules.py` (`content.heading` must remain intact for `document.title`, search, and data integrity tests).
- Modifying `data/ui-strings.js` or `index.html`.

## 3. Acceptance Criteria
- [x] **AC-1 (Pure Eyebrow Helper)**: Given a localized article `content` object (`{ heading, title }`), when `getArticleEyebrow(content)` is called, then:
  - if `heading` contains `title` after a separator (e.g., `"<label>. <title>"` or `"<label>. <title>."`), it returns only `<label>` with no trailing period or whitespace (e.g., `"Стаття 1"`, `"Article 1"`, `"Стаття 2а"`, `"Article 2a"`, `"Article 2 bis"`, `"Стаття 20а"`, `"Article 20a"`, `"Article 20 bis"`, `"Article 24"`);
  - if `heading` does not duplicate `title` (such as `sources`), it returns `heading` trimmed as-is;
  - if the input is missing, `null`, `undefined`, empty, or non-string, it safely returns `""`.
- [x] **AC-2 (Single-Article Reader View)**: Given any of the 45 numbered articles in `uk`, `en`, or `fr`, when `renderArticle()` renders `#reader-view`, then `.article-eyebrow` displays the deduplicated label from `getArticleEyebrow(activeContent)` and `<h1 class="article-title">` displays `activeContent.title` without title duplication.
- [x] **AC-3 (Side-by-Side Compare View)**: Given compare mode with any combination of `uk`, `en`, and `fr`, when `renderArticle()` renders `#compare-view`, then each `.compare-card` displays the deduplicated label from `getArticleEyebrow(content)` in `.article-eyebrow` and `content.title` in `<h2 class="compare-card-title">` without title duplication.
- [x] **AC-4 (Special Non-Numbered Article `sources`)**: Given the `sources` entry (`section-7`), when rendered in `#reader-view` or `#compare-view`, then `.article-eyebrow` remains `"Джерела"` (`uk`), `"Sources"` (`en`), and `"Sources"` (`fr`), paired with `content.title`.
- [x] **AC-5 (No Regressions)**: Given any article and language, when navigating or searching, then `document.title` continues to display `<content.heading> — <siteTitle>`, and `renderToc`, Previous/Next pagination, and `filterArticles` continue to behave identically.
- [x] **AC-6 (Offline Unit Tests & Verification)**: Given the updated `js/app.js` and `tests/verify_app.mjs`, when running the project test and lint commands, then all new eyebrow helper tests (all 46 articles across `uk`/`en`/`fr`, specific edge cases, and null/empty inputs) and all existing checks pass cleanly.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `js/app.js`
  - `tests/verify_app.mjs`
- **Verification Commands**:
  - `python3 tests/verify_data.py && node --test tests/verify_app.mjs`
  - `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py && node --check data/rules-data.js && node --check data/ui-strings.js && node --check js/app.js`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08T09:31:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-08T09:31:30Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated spec and dependencies; assigned to `dev-article-eyebrow` on branch `ticket/TICKET-010-deduplicate-article-titles`. |
| 2026-12-08T09:33:55Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | All AC-1..AC-6 verified on `0bc1717`; 17/17 Python tests, 12/12 Node tests, and lint checks passed. |
| 2026-12-08T09:34:20Z | `pm-manager -> human` | `DONE` | 0 | Branch merged into `main` with all checks passing; ticket moved to `done/`. |
