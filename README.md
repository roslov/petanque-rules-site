# Official Pétanque Rules (UK / EN / FR)

A zero-build, static multilingual web reader for the Official FIPJP Rules of Pétanque in **Ukrainian (`uk`)**, **English (`en`)**, and **French (`fr`)** with side-by-side article comparison.

## Features

- **Zero build step & offline-ready**: Pure HTML5, CSS3, and vanilla JavaScript with no external CDN scripts, stylesheets, or bundler required. Works via both `file://` and local/static `http://` hosting.
- **Complete multilingual coverage**: All **6 sections** and **45 articles** (`article-1`, `article-2`, `article-2a`, `article-3`–`article-20`, `article-20a`, `article-21`–`article-43`) with 1:1 parity across `uk`, `en`, and `fr`.
- **Language switcher**: Instant switching between Ukrainian, English, and French with `localStorage` persistence.
- **Side-by-side comparison**: Compare any 2 or all 3 languages for the current article in parallel columns.
- **Live search & navigation**: Filter articles by number, title, or rule text in the active language; navigate via the table of contents, Previous/Next buttons, or `ArrowLeft`/`ArrowRight` keyboard shortcuts.
- **Deep-linking**: Shareable URL hashes preserve language, article, and comparison languages (e.g., `#lang=en&article=article-20a&compare=uk,en`).

## Running Locally

No installation or compilation is needed.

### Option 1: Open directly in a browser
Open `index.html` directly from your file manager or browser (`file://`).

### Option 2: Serve with a local static HTTP server
```bash
python3 -m http.server 8000
```
Then visit `http://localhost:8000`.

## Refreshing Rules Data

To re-fetch and regenerate `data/rules.json` and `data/rules-data.js` from upstream `roslov/petanque-rules` (requires network access):

```bash
python3 scripts/fetch_rules.py
```

## Offline Automated Verification

Both test suites run 100% offline using only the Python 3 and Node.js standard libraries:

```bash
python3 tests/verify_data.py
node --test tests/verify_app.mjs
```

- `tests/verify_data.py` validates `data/rules.json`, `data/rules-data.js`, and `data/ui-strings.js` (section/article counts, multilingual parity, `<script>` sanitization, JS syntax, and UI string key parity).
- `tests/verify_app.mjs` validates `index.html` asset wiring and DOM hooks, `styles/main.css` structure, and `js/app.js` pure helper functions (`parseHash`, `buildHash`, `filterArticles`, `getAdjacentArticleIds`, `normalizeCompareLangs`).

## Attribution

Rules text is sourced from [roslov/petanque-rules](https://github.com/roslov/petanque-rules) (Official FIPJP Pétanque Rules).
