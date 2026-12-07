---
id: TICKET-003
title: "Implement vanilla JS navigation, language switching, search, and article comparison"
status: done
priority: P1
depends_on:
  - "TICKET-001"
  - "TICKET-002"
assigned_to: dev-vanilla-js
branch: "ticket/TICKET-003-vanilla-js-app"
retry_count: 0
max_retries: 2
external_ref: ""
created_at: "2026-12-07T23:38:00Z"
updated_at: "2026-12-07T23:45:30Z"
---

# [TICKET-003] Implement vanilla JS navigation, language switching, search, and article comparison

## 1. Context & Problem Statement
With structured UK/EN/FR rules data (`TICKET-001`) and the semantic HTML/CSS shell (`TICKET-002`) in place, the application needs pure vanilla JavaScript (`js/app.js`) with zero build step to power:
- Table of contents rendering and article navigation (click, prev/next, keyboard shortcuts, deep-linkable URL hash).
- Instant language switching (`uk` / `en` / `fr`) for both rules content and UI chrome.
- Article-level side-by-side comparison of 2 or 3 language versions.
- Client-side search/filter across articles in the active language.

## 2. Scope
### In Scope
- `js/app.js`: Pure vanilla JS (no build step, works on both `file://` and `http://`) that:
  - Exports pure state/helper functions when `typeof module !== 'undefined' && module.exports` is present (`parseHash`, `buildHash`, `filterArticles`, `getAdjacentArticleIds`, `normalizeCompareLangs`) so `TICKET-004` can unit-test them offline in Node.js without a browser.
  - Auto-initializes on `DOMContentLoaded` in the browser using `window.PETANQUE_RULES_DATA` and `window.PETANQUE_UI_STRINGS`.
  - **URL Hash Deep-Linking**: Reads and writes hash parameters such as `#lang=uk&article=article-6` and `#lang=uk&article=article-6&compare=uk,en` (or `uk,en,fr`), handling `hashchange` events cleanly. Persists preferred language in `localStorage` (wrapped in `try/catch` for restricted environments).
  - **Language Switching**: Clicking `[data-lang]` updates `state.lang`, `document.documentElement.lang`, `document.title`, all `[data-i18n]` elements, TOC titles, and the active article view.
  - **Article Navigation**: Renders all 7 sections and 44 articles in `#toc-nav`, marks active article with `aria-current="page"`, updates `#prev-article-btn` / `#next-article-btn` (disabled at boundaries), scrolls main content to top on article change, and supports `ArrowLeft` / `ArrowRight` keyboard navigation when focus is not in an input.
  - **Article-Level Comparison**: Clicking `#compare-toggle` switches between `#reader-view` and `#compare-view` and shows `#compare-bar`. Users can select any 2 or 3 languages (`uk`, `en`, `fr`) to compare the current article side-by-side (enforcing at least 2 selected languages when in compare mode). Navigating to another article keeps compare mode active and updates all columns synchronously.
  - **Search / Filter**: Typing in `#search-input` filters `#toc-nav` articles by article number, title, or body text in the active language, displays match count in `#search-status`, and `#search-clear` resets the filter.
  - **Utilities**: `#copy-link-btn` copies the current deep-link URL to clipboard (with fallback) and shows brief feedback in `#copy-feedback`. Mobile `#menu-toggle`, `#sidebar-close`, `#sidebar-backdrop`, and `Escape` key toggle the sidebar drawer cleanly.

### Out of Scope
- Modifying `data/*`, `index.html`, `styles/main.css`, or `tests/*`.
- Using external JS libraries or bundlers.

## 3. Acceptance Criteria
- [ ] **AC-1**: Given `js/app.js`, when checked with `node --check js/app.js`, then it passes with zero syntax errors.
- [ ] **AC-2**: Given exported pure helpers (`parseHash`, `buildHash`, `filterArticles`, `getAdjacentArticleIds`, `normalizeCompareLangs`), when invoked in Node.js, then deep-link round-tripping, boundary prev/next (`article-1` has `prev: null`, `article-43` has `next: null`), search filtering, and 2-/3-language comparison normalization all behave deterministically.
- [ ] **AC-3**: Given the browser UI, when switching between `uk`, `en`, and `fr`, then UI chrome, TOC, and article content all update to the selected language and `document.documentElement.lang` matches.
- [ ] **AC-4**: Given compare mode is toggled on, when viewing any article, then 2 or 3 selected language versions render side-by-side in `#compare-view` and stay synchronized when clicking Next/Previous or another TOC item.

## 4. Target Paths & Verification Commands
- **Expected Touched Paths**:
  - `js/app.js`
- **Verification Commands**:
  - `node --check js/app.js`
  - `node -e "const app = require('./js/app.js'); const data = require('./data/rules-data.js'); const h = app.buildHash({lang:'en', article:'article-2a', compare:['en','fr']}); const p = app.parseHash(h); if (p.lang !== 'en' || p.article !== 'article-2a' || p.compare.join(',') !== 'en,fr') process.exit(1); const adj = app.getAdjacentArticleIds(data.articles, 'article-1'); if (adj.prev !== null || adj.next !== 'article-2') process.exit(1); console.log('APP LOGIC OK');"`

## 5. Open Questions / Blockers
- None.

## 6. Handoff Log
| Timestamp (UTC) | Transition | Status | Retry | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07T23:38:00Z | `ba-analyst -> pm-manager` | `SPEC_READY` | 0 | Initial ticket specification created in `backlog/`. |
| 2026-12-07T23:42:00Z | `pm-manager -> dev-engineer` | `IN_PROGRESS` | 0 | Unblocked after `TICKET-001` & `TICKET-002` merged to `main`; moved to `in-progress/` on branch `ticket/TICKET-003-vanilla-js-app`. Note: `data/rules-data.js` has 6 sections and 45 articles (including `20a`). |
| 2026-12-07T23:45:06Z | `qa-verifier -> pm-manager` | `APPROVED` | 0 | Verified commit `199acc7` (`js/app.js` syntax, pure helpers, DOM hooks, i18n, search, compare). |
| 2026-12-07T23:45:30Z | `pm-manager -> done` | `DONE` | 0 | Merged `ticket/TICKET-003-vanilla-js-app` into `main` and moved ticket to `done/`. |
