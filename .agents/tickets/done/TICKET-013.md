---
id: TICKET-013
title: "Sync rewritten Ukrainian rules translation from upstream v2.3.0 (464b6ab)"
status: done
priority: P1
depends_on: []
assigned_to: dev-rules-sync-2
branch: "ticket/TICKET-013-rules-sync-2-3-0"
retry_count: 0
max_retries: 2
external_ref: "https://github.com/roslov/petanque-rules/compare/1c0f0a4...464b6ab"
created_at: "2026-12-30T19:53:00Z"
updated_at: "2026-12-30T19:56:50Z"
---

# [TICKET-013] Sync rewritten Ukrainian rules translation from upstream v2.3.0 (464b6ab)

## 1. Context & Problem Statement
Upstream repository `https://github.com/roslov/petanque-rules` advanced 1 commit beyond tag `2.2.0` (`1c0f0a463dce6a5f02870f6ca4ac2b24db04acee`) to tag `2.3.0` / `main` (`464b6abec32c93b05c909a0ff59367844bd2b124`):
- `464b6ab` — `Rewritten Ukrainian translation` (2026-12-30)

Modified upstream files (`1c0f0a4...464b6ab`):
- `Petanque-Rules-UKR.md` (+269 / -254)
- `Petanque-Rules-ENG.md` — unchanged (0 diffs)
- `Petanque-Rules-FRA.md` — unchanged (0 diffs)

Read-only verification using `scripts/fetch_rules.py` (`parse_document`) against upstream `464b6ab`, local `data/rules.json` (HEAD `55a29c9`), `js/app.js`, and `tests/verify_data.py` confirmed:
- All three languages parse cleanly into **7 sections** and **46 articles** (1:1 parity: `article-1`, `article-2`, `article-2a`, `article-3`–`article-20`, `article-20a`, `article-21`–`article-43`, `sources`).
- `meta.titles.uk` updates from `"Офіційні правила спортивного петанку"` to `"Офіційні правила гри в петанк"`, and `meta.updatedAt` refreshes to the UTC ISO-8601 generation timestamp. `meta.source`, `meta.languages`, `meta.titles.en`, `meta.titles.fr`, `meta.sectionCount`, `meta.articleCount`, and all 7 `sections` objects (`id`, `order`, `titles`, `articleIds`) have **0 diffs**.
- All **46 `uk` entries** (`article-1`–`article-43` + `sources`) changed, including **24 `uk` headings/titles**. **0 `en` articles** and **0 `fr` articles** changed.
- All **22 internal `#article-*` anchors per language** resolve to valid article IDs (**0 broken anchors**), all list tags are balanced, there are **0 `<script` tags**, `article-43` remains free of `<p>---</p>` and `fipjp.org` URLs, `app.js` `getArticleEyebrow` passes across all 46 UK articles, and UK search for `"кошонет"` matches 21 articles.
- Two intentional upstream Ukrainian Markdown formatting changes require targeted assertion updates in `tests/verify_data.py`:
  1. `test_nested_lists_and_balanced_list_tags`: Ukrainian `article-7` now matches French's flat `<ol>` with `<p>` continuation paragraphs inside item 3 (no nested `<ul>`/`<ol>`). `("article-7", "uk")` must be removed from `expected_nested`, while `("article-7", "en")`, `("article-15", "uk"/"en"/"fr")`, `("article-20a", "uk"/"en"/"fr")`, and `("article-36", "uk"/"en"/"fr")` have nested lists and should be verified.
  2. `test_sources_section_and_clickable_links`: Ukrainian `sources` now uses named Markdown links (`[Французький текст FIPJP](https://fipjp.org/images/reglemts-rules2027/Reglement-petanque-2027_fr.pdf)` and `[Англійський текст FIPJP](https://fipjp.org/images/reglemts-rules2027/FIPJP_Rules_petanque_2027.pdf)`) instead of bare URLs as anchor text. `link_re` must be updated from requiring visible link text to start with `https://fipjp.org/` to matching non-empty anchor text on a `https://fipjp.org/...` link: `r'<a href="https://fipjp\.org/[^"]+" target="_blank" rel="noopener noreferrer">[^<]+</a>'`.

Because regenerating `data/rules.json` + `data/rules-data.js` and updating `tests/verify_data.py` must land together for the offline verification suite to pass, this is authored as a single atomic ticket.

## 2. Scope
### In Scope
- Regenerate `data/rules.json` and `data/rules-data.js` from upstream `roslov/petanque-rules` tag `2.3.0` (`464b6abec32c93b05c909a0ff59367844bd2b124`) by running `python3 scripts/fetch_rules.py` (if upstream `main` has since advanced past `464b6ab`, fetch the three Markdown files at commit `464b6abec32c93b05c909a0ff59367844bd2b124` using the existing `parse_document` / `write_outputs` logic without modifying `scripts/fetch_rules.py`).
- Update `tests/verify_data.py`:
  - In `test_nested_lists_and_balanced_list_tags`, remove `("article-7", "uk")` from `expected_nested` and verify nested lists for `("article-7", "en")`, `("article-15", "uk")`, `("article-15", "en")`, `("article-15", "fr")`, `("article-20a", "uk")`, `("article-20a", "en")`, `("article-20a", "fr")`, `("article-36", "uk")`, `("article-36", "en")`, and `("article-36", "fr")`.
  - In `test_sources_section_and_clickable_links`, update `link_re` to `r'<a href="https://fipjp\.org/[^"]+" target="_blank" rel="noopener noreferrer">[^<]+</a>'` so named `fipjp.org` links in `uk` and bare-URL `fipjp.org` links in `en`/`fr` are both validated.

### Out of Scope
- Any edits to `scripts/fetch_rules.py`, `js/app.js`, `styles/main.css`, `index.html`, `data/ui-strings.js`, `tests/verify_app.mjs`, or documentation files (such as `README.md`).
- Manual edits to UK, EN, or FR rules text outside the exact upstream `2.3.0` (`464b6ab`) Markdown sources.

## 3. Acceptance Criteria
- [x] **AC-1 (Upstream UK Parity — v2.3.0 `464b6ab`)**: Given `data/rules.json` and `data/rules-data.js` are regenerated from `roslov/petanque-rules` tag `2.3.0` (`464b6abec32c93b05c909a0ff59367844bd2b124`), when comparing every article's `heading`, `title`, `html`, and `text` across `uk`, `en`, and `fr` against `parse_document()` output for upstream `Petanque-Rules-{UKR,ENG,FRA}.md` at `464b6ab`, then all 46 entries match upstream byte-for-byte — reflecting all 46 updated `uk` entries (including 24 updated `uk` headings/titles), with 0 diffs across all 46 `en` and 46 `fr` entries compared to `55a29c9`.
- [x] **AC-2 (Meta, Sections, and Bundle Parity)**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when comparing against `55a29c9`, then `meta.titles.uk` equals `"Офіційні правила гри в петанк"`, `meta.updatedAt` is a valid UTC ISO-8601 timestamp (`YYYY-MM-DDTHH:MM:SSZ`), `meta.source`, `meta.languages`, `meta.titles.en`, `meta.titles.fr`, `meta.sectionCount`, `meta.articleCount`, and all 7 `sections` objects are identical, and `data/rules-data.js` exports the exact same dataset object as `data/rules.json`.
- [x] **AC-3 (Structural Integrity, Anchors, Lists, and Sources)**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when inspecting structure and HTML across `uk`, `en`, and `fr`, then:
  - Exactly **7 sections** and **46 articles** are present in expected order with 1:1 `uk`/`en`/`fr` parity;
  - All list tags (`<ul>`, `<ol>`, `<li>`) are balanced and closed across all 46 × 3 entries, Ukrainian `article-7` uses a flat `<ol>` with `<p>` continuation paragraphs inside item 3, and nested lists are intact in `("article-7", "en")`, `("article-15", "uk"/"en"/"fr")`, `("article-20a", "uk"/"en"/"fr")`, and `("article-36", "uk"/"en"/"fr")`;
  - Every internal `#article-*` anchor resolves to an existing article ID (**22 internal anchors per language**, **0 broken anchors**);
  - `article-43` contains no `<p>---</p>` separator or `fipjp.org` URL, and no article contains `<script` tags;
  - `sources` links are clickable `target="_blank" rel="noopener noreferrer"` anchors pointing to `https://fipjp.org/...` (named Ukrainian links `Французький текст FIPJP` / `Англійський текст FIPJP` in `uk`, bare URLs in `en`/`fr`).
- [x] **AC-4 (Targeted Updates to `tests/verify_data.py`)**: Given `tests/verify_data.py` is updated for the upstream Ukrainian formatting changes, when inspecting and running `tests/verify_data.py`, then:
  - `test_nested_lists_and_balanced_list_tags` no longer expects a nested list in `("article-7", "uk")`, explicitly verifies nested lists in `("article-7", "en")`, `("article-15", "uk"/"en"/"fr")`, `("article-20a", "uk"/"en"/"fr")`, and `("article-36", "uk"/"en"/"fr")`, and still verifies balanced list tags across all entries;
  - `test_sources_section_and_clickable_links` validates clickable `fipjp.org` links via `r'<a href="https://fipjp\.org/[^"]+" target="_blank" rel="noopener noreferrer">[^<]+</a>'` across `uk`, `en`, and `fr`.
- [x] **AC-5 (Offline Verification & Scope Discipline)**: Given the branch diff contains only `data/rules.json`, `data/rules-data.js`, and `tests/verify_data.py`, when running the repository's offline test and lint verification commands, then all checks exit with code `0`.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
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
| 2026-12-30T19:53:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-30T19:53:52Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated spec and DAG (`depends_on: []`); moved `TICKET-013` to `in-progress/` for `dev-rules-sync-2`. |
| 2026-12-30T19:55:20Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Regenerated `data/rules.json` and `data/rules-data.js` and updated `tests/verify_data.py` on `ticket/TICKET-013-rules-sync-2-3-0` (`faad904`); tests (17/17 Python, 13/13 Node) and lints passed. |
| 2026-12-30T19:56:23Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Independent audit passed AC-1..AC-5 byte-for-byte vs `roslov/petanque-rules@464b6ab`; 17/17 Python, 13/13 Node, and all lints exit 0. |
| 2026-12-30T19:56:50Z | `pm-manager -> human` | `DONE` | 0 | Merge into `main` (`81f8ef4`) confirmed and re-verified; moved `TICKET-013` to `done/`. |
