---
id: TICKET-012
title: "Sync UK/EN/FR rules translations from upstream v2.2.0 (1c0f0a4)"
status: done
priority: P1
depends_on: []
assigned_to: dev-rules-sync
branch: "ticket/TICKET-012-rules-sync-2-2-0"
retry_count: 0
max_retries: 2
external_ref: "https://github.com/roslov/petanque-rules/compare/943092b...1c0f0a4"
created_at: "2026-12-30T17:14:00Z"
updated_at: "2026-12-30T17:15:53Z"
---

# [TICKET-012] Sync UK/EN/FR rules translations from upstream v2.2.0 (1c0f0a4)

## 1. Context & Problem Statement
Upstream repository `https://github.com/roslov/petanque-rules` advanced 4 commits beyond tag `2.1.0` (`943092bb7dc9a0a57687396299239b14c8a9319d`) to tag `2.2.0` / `main` (`1c0f0a463dce6a5f02870f6ca4ac2b24db04acee`):
- `50a1c03` — Updated English version with newer translation
- `449d78a` — Updated French version with newer translation. Added missing anchor links
- `26c558f` — Updated Ukrainian version based on the latest updates of French and English versions
- `1c0f0a4` — Improved Ukrainian translation

Modified upstream files (`943092b...1c0f0a4`):
- `Petanque-Rules-ENG.md` (+177 / -170)
- `Petanque-Rules-FRA.md` (+17 / -15)
- `Petanque-Rules-UKR.md` (+69 / -65)

Read-only discovery using `scripts/fetch_rules.py` (`parse_document`) against upstream `1c0f0a4` and local `data/rules.json` (plus `tests/verify_data.py` conventions) confirmed:
- All three languages parse cleanly into **7 sections** and **46 articles** (1:1 parity: `article-1`, `article-2`, `article-2a`, `article-3`–`article-20`, `article-20a`, `article-21`–`article-43`, `sources`).
- `meta.source`, `meta.languages`, `meta.titles` (`uk`, `en`, `fr`), `meta.sectionCount`, `meta.articleCount`, and all 7 `sections` objects (`id`, `order`, `titles`, `articleIds`) have **0 diffs**. (`meta.updatedAt`, introduced in commit `f142f97`, is automatically refreshed to the generation UTC ISO-8601 timestamp by `scripts/fetch_rules.py`.)
- **31 UK articles changed** (`article-1`–`article-11`, `article-13`, `article-15`, `article-16`, `article-19`, `article-20`, `article-20a`, `article-24`, `article-28`, `article-30`, `article-33`–`article-36`, `article-38`–`article-41`, `article-43`, `sources`), including heading updates for `article-7` (`Стаття 7. Регламентні умови кидка кошонета`) and `article-8` (`Стаття 8. Дійсність кидка кошонета`).
- **42 EN articles changed** (`article-1`–`article-24`, `article-26`–`article-28`, `article-30`, `article-33`–`article-43`, `sources`), including heading updates for `article-5`, `article-7`, `article-12`, `article-13`, `article-18`, `article-20a`, and `article-24`.
- **11 FR articles changed** (`article-2a`, `article-8`, `article-18`, `article-19`, `article-20a`, `article-21`, `article-24`, `article-27`, `article-33`, `article-39`, `sources`), with 0 FR heading changes.
- Internal `#article-*` anchor links have **22 anchors per language** across `uk`, `en`, and `fr`, with **0 broken anchors**.
- `sources` updates FIPJP 2027 PDF URLs to `https://fipjp.org/images/reglemts-rules2027/Reglement-petanque-2027_fr.pdf` and `https://fipjp.org/images/reglemts-rules2027/FIPJP_Rules_petanque_2027.pdf`, and `article-43` remains free of `<p>---</p>` and `fipjp.org` links.
- Nested lists in `(article-7, uk/en)`, `(article-20a, uk/en/fr)`, and `(article-36, uk/en/fr)` remain balanced and intact, with 0 `<script` tags across all articles.

Because `python3 scripts/fetch_rules.py` regenerates both `data/rules.json` and `data/rules-data.js` atomically for all three languages with no parser, app, or test changes needed, this is tracked as a single atomic ticket.

## 2. Scope
### In Scope
- Regenerate `data/rules.json` and `data/rules-data.js` from upstream `roslov/petanque-rules` tag `2.2.0` (`1c0f0a463dce6a5f02870f6ca4ac2b24db04acee`) by running `python3 scripts/fetch_rules.py` (if upstream `main` has since advanced past `1c0f0a4`, fetch the three Markdown files at commit `1c0f0a463dce6a5f02870f6ca4ac2b24db04acee` using the existing `parse_document` / `write_outputs` logic without modifying `scripts/fetch_rules.py`).
- Verify `data/rules.json` and `data/rules-data.js` stay in exact sync (including refreshed UTC ISO-8601 `meta.updatedAt`).

### Out of Scope
- Any edits to `scripts/fetch_rules.py`, `js/app.js`, `styles/main.css`, `index.html`, `data/ui-strings.js`, `tests/verify_data.py`, `tests/verify_app.mjs`, or documentation files (such as `README.md`).
- Manual edits to UK, EN, or FR rules text outside the exact upstream `2.2.0` (`1c0f0a4`) Markdown sources.

## 3. Acceptance Criteria
- [x] **AC-1 (Upstream Parity — UK/EN/FR)**: Given `data/rules.json` and `data/rules-data.js` are regenerated from `roslov/petanque-rules` tag `2.2.0` (`1c0f0a463dce6a5f02870f6ca4ac2b24db04acee`), when comparing every article's `heading`, `title`, `html`, and `text` across `uk`, `en`, and `fr` against `parse_document()` output for the upstream `Petanque-Rules-{UKR,ENG,FRA}.md` files at `1c0f0a4`, then all 46 entries match upstream byte-for-byte — reflecting the 31 changed `uk` articles (incl. `article-7` and `article-8` headings), 42 changed `en` articles (incl. `article-5`, `article-7`, `article-12`, `article-13`, `article-18`, `article-20a`, `article-24` headings), and 11 changed `fr` articles (with 0 FR heading diffs), and leaving all remaining articles unchanged.
- [x] **AC-2 (Structural Integrity & Anchors)**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when inspecting structure and HTML across all three languages, then:
  - Exactly **7 sections** and **46 articles** are present in expected order with 1:1 `uk`/`en`/`fr` parity;
  - All nested lists (`article-7` in `uk`/`en`, `article-20a` and `article-36` in `uk`/`en`/`fr`) are balanced and intact;
  - Every internal `#article-*` anchor resolves to an existing article ID (**0 broken anchors**, 22 internal anchors per language);
  - `article-43` contains no `<p>---</p>` separator or `fipjp.org` URL, and no article contains `<script` tags;
  - `sources` links are clickable `target="_blank" rel="noopener noreferrer"` anchors pointing to the updated `fipjp.org` 2027 PDFs (`Reglement-petanque-2027_fr.pdf` and `FIPJP_Rules_petanque_2027.pdf` for `uk`; `FIPJP_Rules_petanque_2027.pdf` for `en`; `Reglement-petanque-2027_fr.pdf` for `fr`).
- [x] **AC-3 (No Unintended Meta/Section Changes & Bundle Parity)**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when comparing against `9260097`, then `meta.source`, `meta.languages`, `meta.titles`, `meta.sectionCount`, `meta.articleCount`, and all 7 `sections` objects are identical, `meta.updatedAt` is a valid UTC ISO-8601 timestamp (`YYYY-MM-DDTHH:MM:SSZ`), and `data/rules-data.js` exports the exact same dataset object as `data/rules.json`.
- [x] **AC-4 (Offline Verification & Scope Discipline)**: Given the branch diff contains only `data/rules.json` and `data/rules-data.js`, when running the repository's offline test and lint verification commands, then all checks exit with code `0`.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `data/rules.json`
  - `data/rules-data.js`
- **Verification Commands**:
  - `python3 tests/verify_data.py && node --test tests/verify_app.mjs`
  - `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py && node --check data/rules-data.js && node --check data/ui-strings.js && node --check js/app.js`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-30T17:14:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-30T17:13:50Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated spec and DAG (`depends_on: []`); moved `TICKET-012` to `in-progress/` for `dev-rules-sync`. |
| 2026-12-30T17:14:49Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Regenerated `data/rules.json` and `data/rules-data.js` on `ticket/TICKET-012-rules-sync-2-2-0` (`7840e96`); tests (17/17 Python, 13/13 Node) and lints passed. |
| 2026-12-30T17:15:40Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Independent audit passed AC-1..AC-4 byte-for-byte vs `roslov/petanque-rules@1c0f0a4`; 17/17 Python, 13/13 Node, and all lints exit 0. |
| 2026-12-30T17:15:53Z | `pm-manager -> human` | `DONE` | 0 | Merge into `feature/2027-updates` (`5aca41c`) confirmed and re-verified; moved `TICKET-012` to `done/`. |
