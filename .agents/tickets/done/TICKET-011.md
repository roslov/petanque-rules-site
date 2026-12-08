---
id: TICKET-011
title: "Sync improved Ukrainian rules translation from upstream commit 943092b"
status: done
priority: P1
depends_on: []
assigned_to: dev-uk-rules-sync
branch: "ticket/TICKET-011-uk-rules-sync"
retry_count: 0
max_retries: 2
external_ref: "https://github.com/roslov/petanque-rules/commit/943092bb7dc9a0a57687396299239b14c8a9319d"
created_at: "2026-12-08T13:22:00Z"
updated_at: "2026-12-08T13:25:00Z"
---

# [TICKET-011] Sync improved Ukrainian rules translation from upstream commit 943092b

## 1. Context & Problem Statement
Upstream repository `https://github.com/roslov/petanque-rules` landed commit `943092bb7dc9a0a57687396299239b14c8a9319d` ("Improved Ukrainian translation", currently `HEAD` of `main`), modifying only `Petanque-Rules-UKR.md` (199 additions, 199 deletions).

Discovery against local `scripts/fetch_rules.py`, `data/rules.json`, `tests/verify_data.py`, and `tests/verify_app.mjs` confirmed:
- All 45 numbered Ukrainian articles (`article-1`, `article-2`, `article-2a`, `article-3`–`article-20`, `article-20a`, `article-21`–`article-43`) have updated `html` and `text` content.
- Ukrainian document title (`meta.titles.uk`), all 7 section titles, all 46 article headings/titles, and the `sources` entry are unchanged.
- `en` and `fr` datasets are completely unchanged (0 diffs).
- Nested lists in `article-7`, `article-20a`, and `article-36` remain intact, and `"кошонет"` still matches 20 Ukrainian articles. No parser (`scripts/fetch_rules.py`) or test (`tests/verify_data.py`, `tests/verify_app.mjs`) modifications are required.

We need to regenerate the vendored data files (`data/rules.json` and `data/rules-data.js`) so the site serves the exact upstream Ukrainian translation from commit `943092bb7dc9a0a57687396299239b14c8a9319d`.

## 2. Scope
### In Scope
- Regenerate `data/rules.json` and `data/rules-data.js` by running `python3 scripts/fetch_rules.py` (or fetching `Petanque-Rules-UKR.md` at commit `943092bb7dc9a0a57687396299239b14c8a9319d` if `main` has since advanced).
- Confirm that only `uk` content for `article-1` through `article-43` (including `article-2a` and `article-20a`) changes in `data/rules.json` and `data/rules-data.js`, while `en`, `fr`, `meta`, `sections`, and `sources` remain identical.

### Out of Scope
- Any edits to `scripts/fetch_rules.py`, `js/app.js`, `index.html`, `styles/main.css`, `data/ui-strings.js`, `tests/verify_data.py`, or `tests/verify_app.mjs`.
- Any manual edits to Ukrainian, English, or French rules text outside the exact upstream commit `943092bb7dc9a0a57687396299239b14c8a9319d`.

## 3. Acceptance Criteria
- [x] **AC-1**: Given `data/rules.json` and `data/rules-data.js` are regenerated from upstream commit `943092bb7dc9a0a57687396299239b14c8a9319d`, when comparing `uk` article bodies against parsed `Petanque-Rules-UKR.md` at that commit, then all 45 numbered articles (`article-1`..`article-43`, including `article-2a` and `article-20a`) match upstream exactly (for example, `article-1` `uk.text` contains `"Інші формати гри заборонені."` and `"Мета гри — розташувати свої кулі ближче до цілі (кошонета), ніж кулі суперника."`, and `article-2` `uk.text` contains `"Матеріал — метал."`).
- [x] **AC-2**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when comparing `en` and `fr` sections, titles, headings, `html`, and `text`, as well as `meta`, `sections`, and `sources` across all three languages against the previous commit, then zero unintended changes exist.
- [x] **AC-3**: Given the regenerated `data/rules.json` and `data/rules-data.js`, when running the project test and lint verification commands offline, then all checks pass with exit code 0.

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
| 2026-12-08T13:22:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-08T13:22:30Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated spec and DAG; moved `TICKET-011` to `in-progress/`. |
| 2026-12-08T13:23:42Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Regenerated `data/rules.json` and `data/rules-data.js` on `ticket/TICKET-011-uk-rules-sync` (`df85cc4`); all tests and lints passed. |
| 2026-12-08T13:24:24Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Verified AC-1, AC-2, AC-3 byte-for-byte against upstream `943092b`; 17/17 Python tests, 12/12 Node tests, and all lints passed. |
| 2026-12-08T13:25:00Z | `pm-manager -> human` | `DONE` | 0 | Branch merged into `main` and re-verified; moved `TICKET-011` to `done/`. |
