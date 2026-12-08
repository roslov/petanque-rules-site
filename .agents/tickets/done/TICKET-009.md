---
id: TICKET-009
title: "Add standard Python cache ignore patterns to .gitignore"
status: done
priority: P2
depends_on: []
assigned_to: dev-gitignore
branch: "ticket/TICKET-009-python-gitignore"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-08T00:32:14Z"
updated_at: "2026-12-08T00:35:00Z"
---

# [TICKET-009] Add standard Python cache ignore patterns to .gitignore

## 1. Context & Problem Statement
Running Python scripts and verification commands (`python3 -m py_compile ...`, `python3 tests/verify_data.py`) generates bytecode cache directories such as `scripts/__pycache__/` and `tests/__pycache__/`.

Currently, `.gitignore` only ignores `.idea/`:
```gitignore
# IDE metadata
.idea/
```
As a result, `git status --short` reports untracked Python cache directories (`?? scripts/__pycache__/`, `?? tests/__pycache__/`). Adding standard Python cache ignore patterns to `.gitignore` keeps the working tree clean and prevents accidental commits of bytecode or tool cache artifacts.

## 2. Scope
### In Scope
- Update `.gitignore` to preserve existing entries (`.idea/`) and add a dedicated section for standard Python bytecode and tool cache ignore patterns:
  - `__pycache__/`
  - `*.py[cod]`
  - `*$py.class`
  - `.pytest_cache/`
  - `.mypy_cache/`
  - `.ruff_cache/`
- Untrack any Python cache files/directories from the git index (`git rm -r --cached`) if any are tracked at implementation time (currently `git ls-files` reports none tracked).
- Verify ignore behavior offline using `git check-ignore` and `git status`, and run the existing project test and lint suites.

### Out of Scope
- Modifying application source code, data files, scripts, or test suites.
- Adding unrelated ignore rules for build systems or frameworks not used by this repository.
- Running `git push` or modifying remote branches.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given the repository `.gitignore` file, when inspecting its contents, then `.idea/` is preserved and standard Python cache patterns (`__pycache__/`, `*.py[cod]`, `*$py.class`, `.pytest_cache/`, `.mypy_cache/`, `.ruff_cache/`) are present.
- [ ] **AC-2**: Given `scripts/__pycache__/`, `tests/__pycache__/`, and representative paths (`scripts/__pycache__/fetch_rules.cpython-312.pyc`, `foo.pyo`, `bar.pyd`, `baz$py.class`, `.pytest_cache/`, `.mypy_cache/`, `.ruff_cache/`), when running `git check-ignore -v` on each path, then git confirms every path is ignored by `.gitignore`.
- [ ] **AC-3**: Given the repository after running `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py` and `python3 tests/verify_data.py`, when checking `git status --short` and `git ls-files`, then no Python cache files or `__pycache__/` directories are tracked or reported as untracked.
- [ ] **AC-4**: Given the updated `.gitignore`, when running the project test and lint commands offline, then all checks exit with code 0.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `.gitignore`
- **Verification Commands**:
  - `git check-ignore -v scripts/__pycache__/ tests/__pycache__/ scripts/__pycache__/fetch_rules.cpython-312.pyc foo.pyo bar.pyd 'baz$py.class' .pytest_cache/ .mypy_cache/ .ruff_cache/`
  - `python3 tests/verify_data.py && node --test tests/verify_app.mjs`
  - `python3 -m py_compile scripts/fetch_rules.py tests/verify_data.py && node --check data/rules-data.js && node --check data/ui-strings.js && node --check js/app.js`
  - `git status --short`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08T00:32:14Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-08T00:33:00Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Validated `TICKET-009` (no blockers/dependencies); moved to `in-progress/` for `dev-gitignore` on `ticket/TICKET-009-python-gitignore`. |
| 2026-12-08T00:33:54Z | `dev-engineer -> qa-verifier` | `READY_FOR_QA` | 0 | Implemented Python cache ignore patterns in `.gitignore` on `ticket/TICKET-009-python-gitignore` (`f11e050`). |
| 2026-12-08T00:34:32Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | All ACs (AC-1..AC-4) and test/lint checks passed. |
| 2026-12-08T00:35:00Z | `pm-manager -> human` | `DONE` | 0 | Merged `ticket/TICKET-009-python-gitignore` locally into `main`, moved ticket to `done/`, updated `board.json`. |
