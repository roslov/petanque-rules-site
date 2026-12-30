import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const app = require(path.join(REPO_ROOT, 'js', 'app.js'));
const rulesData = require(path.join(REPO_ROOT, 'data', 'rules-data.js'));
const uiStrings = require(path.join(REPO_ROOT, 'data', 'ui-strings.js'));

const indexHtml = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
const mainCss = fs.readFileSync(path.join(REPO_ROOT, 'styles', 'main.css'), 'utf8');

test('index.html wires local assets and has no external script/stylesheet dependencies', () => {
  assert.match(indexHtml, /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']styles\/main\.css["']/i);
  assert.match(indexHtml, /<script\b[^>]*src=["']data\/rules-data\.js["']/i);
  assert.match(indexHtml, /<script\b[^>]*src=["']data\/ui-strings\.js["']/i);
  assert.match(indexHtml, /<script\b[^>]*src=["']js\/app\.js["']/i);

  assert.doesNotMatch(
    indexHtml,
    /<script\b[^>]*src=["']https?:\/\//i,
    'index.html must not load external scripts'
  );
  assert.doesNotMatch(
    indexHtml,
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']https?:\/\//i,
    'index.html must not load external stylesheets'
  );

  const requiredIds = [
    'menu-toggle',
    'sidebar',
    'sidebar-close',
    'sidebar-backdrop',
    'lang-switcher',
    'compare-toggle',
    'compare-bar',
    'search-input',
    'search-clear',
    'search-status',
    'toc-nav',
    'article-section-label',
    'copy-link-btn',
    'copy-feedback',
    'reader-view',
    'compare-view',
    'prev-article-btn',
    'next-article-btn',
    'main-content'
  ];

  for (const id of requiredIds) {
    assert.match(
      indexHtml,
      new RegExp(`id=["']${id}["']`),
      `Missing required DOM hook id="${id}" in index.html`
    );
  }
});

test('styles/main.css has balanced braces, :root tokens, responsive and print media rules', () => {
  let depth = 0;
  for (const ch of mainCss) {
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, 'Unexpected closing brace in styles/main.css');
  }
  assert.equal(depth, 0, 'Unbalanced braces in styles/main.css');

  assert.match(mainCss, /:root\s*\{/, 'Expected :root CSS custom properties');
  assert.match(mainCss, /--[a-z0-9-]+\s*:/i, 'Expected CSS custom property declarations');
  assert.match(mainCss, /@media\s*\([^)]*(?:max-width|min-width)/i, 'Expected responsive @media rules');
  assert.match(mainCss, /@media\s+print\b/i, 'Expected @media print rules');
});

test('styles/main.css suppresses native search cancel controls on .search-input', () => {
  assert.match(
    mainCss,
    /\.search-input::-webkit-search-cancel-button/,
    'Expected ::-webkit-search-cancel-button suppression on .search-input'
  );
  assert.match(
    mainCss,
    /\.search-input::-webkit-search-decoration/,
    'Expected ::-webkit-search-decoration suppression on .search-input'
  );
  assert.match(
    mainCss,
    /\.search-input::-ms-clear/,
    'Expected ::-ms-clear suppression on .search-input'
  );
});

test('styles/main.css defines nested list styling rules under .article-body', () => {
  assert.match(
    mainCss,
    /\.article-body\s+li\s*>\s*ul/,
    'Expected nested .article-body li > ul rule'
  );
  assert.match(
    mainCss,
    /\.article-body\s+li\s*>\s*ol/,
    'Expected nested .article-body li > ol rule'
  );
  assert.match(
    mainCss,
    /\.article-body\s+li\s*>\s*p/,
    'Expected .article-body li > p spacing rule'
  );
  assert.match(
    mainCss,
    /list-style-type\s*:\s*circle\s*;/,
    'Expected nested circle list marker style'
  );
  assert.match(
    mainCss,
    /list-style-type\s*:\s*square\s*;/,
    'Expected deeply nested square list marker style'
  );
});

test('normalizeCompareLangs handles 2- and 3-language normalization and fallbacks', () => {
  assert.deepEqual(app.normalizeCompareLangs(['en', 'fr'], 'uk'), ['en', 'fr']);
  assert.deepEqual(app.normalizeCompareLangs('uk,en,fr', 'uk'), ['uk', 'en', 'fr']);
  assert.deepEqual(app.normalizeCompareLangs(['FR', 'fr', 'invalid'], 'en'), ['en', 'fr']);
  assert.deepEqual(app.normalizeCompareLangs([], 'fr'), ['fr', 'uk']);
  assert.deepEqual(app.normalizeCompareLangs(null, 'invalid'), ['uk', 'en']);
});

test('parseHash parses full hashes, shorthand hashes, and invalid inputs safely', () => {
  assert.deepEqual(app.parseHash(''), { lang: null, article: null, compare: null });
  assert.deepEqual(app.parseHash(null), { lang: null, article: null, compare: null });
  assert.deepEqual(app.parseHash('#article-6'), {
    lang: null,
    article: 'article-6',
    compare: null
  });
  assert.deepEqual(app.parseHash('#lang=en&article=article-20a'), {
    lang: 'en',
    article: 'article-20a',
    compare: null
  });
  assert.deepEqual(app.parseHash('#lang=fr&article=article-2a&compare=fr,uk'), {
    lang: 'fr',
    article: 'article-2a',
    compare: ['fr', 'uk']
  });
  assert.deepEqual(app.parseHash('#lang=uk&article=article-1&compare=uk,en,fr'), {
    lang: 'uk',
    article: 'article-1',
    compare: ['uk', 'en', 'fr']
  });
  assert.deepEqual(app.parseHash('#lang=de&article=article-5'), {
    lang: null,
    article: 'article-5',
    compare: null
  });
});

test('buildHash constructs canonical hashes and normalizes invalid inputs', () => {
  assert.equal(
    app.buildHash({ lang: 'en', article: 'article-10' }),
    '#lang=en&article=article-10'
  );
  assert.equal(
    app.buildHash({ lang: 'fr', article: 'article-2a', compare: ['fr', 'en'] }),
    '#lang=fr&article=article-2a&compare=fr,en'
  );
  assert.equal(
    app.buildHash({ lang: 'uk', article: 'article-1', compare: ['uk', 'en', 'fr'] }),
    '#lang=uk&article=article-1&compare=uk,en,fr'
  );
  assert.equal(
    app.buildHash({ lang: 'invalid', article: 'article-1', compare: ['uk'] }),
    '#lang=uk&article=article-1'
  );
});

test('filterArticles searches across uk, en, fr and handles empty/non-matching queries', () => {
  const all = rulesData.articles;
  assert.equal(app.filterArticles(all, '', 'en').length, all.length);
  assert.equal(app.filterArticles(all, '   ', 'uk').length, all.length);
  assert.deepEqual(app.filterArticles(null, 'boule', 'en'), []);

  const enJack = app.filterArticles(all, 'jack', 'en');
  assert.ok(enJack.length > 0, 'Expected English search for "jack" to match articles');

  const frBut = app.filterArticles(all, 'but', 'fr');
  assert.ok(frBut.length > 0, 'Expected French search for "but" to match articles');

  const ukKoshonet = app.filterArticles(all, 'кошонет', 'uk');
  assert.ok(ukKoshonet.length > 0, 'Expected Ukrainian search for "кошонет" to match articles');

  const byNumber = app.filterArticles(all, '20a', 'en');
  assert.ok(
    byNumber.some((a) => a.id === 'article-20a'),
    'Expected search for "20a" to match article-20a'
  );

  assert.deepEqual(
    app.filterArticles(all, 'zzzz-nonexistent-term-9999', 'en'),
    []
  );

  // Invalid language falls back to default ('uk')
  assert.equal(
    app.filterArticles(all, 'кошонет', 'invalid').length,
    ukKoshonet.length
  );
});

test('getAdjacentArticleIds handles boundaries and unknown article IDs', () => {
  const all = rulesData.articles;
  const firstId = all[0].id;
  const secondId = all[1].id;
  const lastId = all[all.length - 1].id;
  const prevLastId = all[all.length - 2].id;

  assert.deepEqual(app.getAdjacentArticleIds(all, firstId), {
    prev: null,
    next: secondId
  });
  assert.deepEqual(app.getAdjacentArticleIds(all, secondId), {
    prev: firstId,
    next: all[2].id
  });
  assert.deepEqual(app.getAdjacentArticleIds(all, lastId), {
    prev: prevLastId,
    next: null
  });
  assert.deepEqual(app.getAdjacentArticleIds(all, 'article-unknown'), {
    prev: null,
    next: firstId
  });
  assert.deepEqual(app.getAdjacentArticleIds([], 'article-1'), {
    prev: null,
    next: null
  });
});

test('localized developer attribution is defined in ui-strings, wired in index.html, and styled in styles/main.css', () => {
  assert.equal(uiStrings.uk.developerAttribution, 'Розробив Олександр Рослов');
  assert.equal(uiStrings.en.developerAttribution, 'Developed by Oleksandr Roslov');
  assert.equal(uiStrings.fr.developerAttribution, 'Développé par Oleksandr Roslov');

  const ukKeys = Object.keys(uiStrings.uk).sort();
  assert.deepEqual(Object.keys(uiStrings.en).sort(), ukKeys);
  assert.deepEqual(Object.keys(uiStrings.fr).sort(), ukKeys);

  const footerMatch = indexHtml.match(/<footer\b[^>]*class=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>([\s\S]*?)<\/footer>/i);
  assert.ok(footerMatch, 'Expected <footer class="site-footer"> in index.html');
  assert.match(
    footerMatch[1],
    /data-i18n=["']developerAttribution["']/,
    'Expected data-i18n="developerAttribution" inside .site-footer'
  );

  assert.match(
    mainCss,
    /\.footer-developer\s*\{/,
    'Expected .footer-developer styling rule in styles/main.css'
  );
});

test('getArticleEyebrow deduplicates numbered article headings across all 46 articles and languages', () => {
  assert.equal(typeof app.getArticleEyebrow, 'function');
  assert.equal(rulesData.articles.length, 46);

  for (const article of rulesData.articles) {
    for (const lang of app.SUPPORTED_LANGS) {
      const content = article[lang];
      const eyebrow = app.getArticleEyebrow(content);
      assert.ok(
        eyebrow.length > 0,
        `Expected non-empty eyebrow for ${article.id} (${lang})`
      );
      if (article.id !== 'sources') {
        assert.ok(
          !eyebrow.includes(content.title),
          `Expected eyebrow "${eyebrow}" for ${article.id} (${lang}) not to contain title "${content.title}"`
        );
        assert.ok(
          !/[.\s]$/.test(eyebrow),
          `Expected eyebrow "${eyebrow}" for ${article.id} (${lang}) not to end with period or whitespace`
        );
      }
    }
  }
});

test('getArticleEyebrow returns expected labels for representative articles, edge cases, and invalid inputs', () => {
  const byId = Object.fromEntries(rulesData.articles.map((a) => [a.id, a]));

  assert.equal(app.getArticleEyebrow(byId['article-1'].uk), 'Стаття 1');
  assert.equal(app.getArticleEyebrow(byId['article-1'].en), 'Article 1');
  assert.equal(app.getArticleEyebrow(byId['article-1'].fr), 'Article 1');

  assert.equal(app.getArticleEyebrow(byId['article-2a'].uk), 'Стаття 2а');
  assert.equal(app.getArticleEyebrow(byId['article-2a'].en), 'Article 2a');
  assert.equal(app.getArticleEyebrow(byId['article-2a'].fr), 'Article 2 bis');

  assert.equal(app.getArticleEyebrow(byId['article-20a'].uk), 'Стаття 20а');
  assert.equal(app.getArticleEyebrow(byId['article-20a'].en), 'Article 20a');
  assert.equal(app.getArticleEyebrow(byId['article-20a'].fr), 'Article 20 bis');

  // French trailing-period heading
  assert.equal(app.getArticleEyebrow(byId['article-24'].uk), 'Стаття 24');
  assert.equal(app.getArticleEyebrow(byId['article-24'].en), 'Article 24');
  assert.equal(app.getArticleEyebrow(byId['article-24'].fr), 'Article 24');

  // Non-numbered special entry
  assert.equal(app.getArticleEyebrow(byId.sources.uk), 'Джерела');
  assert.equal(app.getArticleEyebrow(byId.sources.en), 'Sources');
  assert.equal(app.getArticleEyebrow(byId.sources.fr), 'Sources');

  // Invalid/empty inputs
  assert.equal(app.getArticleEyebrow(null), '');
  assert.equal(app.getArticleEyebrow(undefined), '');
  assert.equal(app.getArticleEyebrow({}), '');
  assert.equal(app.getArticleEyebrow({ heading: '   ', title: 'Test' }), '');
  assert.equal(app.getArticleEyebrow({ heading: 123, title: 'Test' }), '');
});

test('localized last-updated datetime is defined in ui-strings, wired in index.html, styled in styles/main.css, and formatted properly', () => {
  assert.equal(uiStrings.uk.lastUpdated, 'Останнє оновлення:');
  assert.equal(uiStrings.en.lastUpdated, 'Last updated:');
  assert.equal(uiStrings.fr.lastUpdated, 'Dernière mise à jour :');

  const ukKeys = Object.keys(uiStrings.uk).sort();
  assert.deepEqual(Object.keys(uiStrings.en).sort(), ukKeys);
  assert.deepEqual(Object.keys(uiStrings.fr).sort(), ukKeys);

  const footerMatch = indexHtml.match(/<footer\b[^>]*class=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>([\s\S]*?)<\/footer>/i);
  assert.ok(footerMatch, 'Expected <footer class="site-footer"> in index.html');
  assert.match(footerMatch[1], /id=["']footer-updated["']/);
  assert.match(footerMatch[1], /data-i18n=["']lastUpdated["']/);
  assert.match(footerMatch[1], /<time\b[^>]*id=["']last-updated-time["']/);

  assert.match(
    mainCss,
    /\.footer-updated\s*\{/,
    'Expected .footer-updated styling rule in styles/main.css'
  );

  assert.equal(typeof app.formatUpdatedAt, 'function');
  assert.match(rulesData.meta.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

  const sample = '2026-12-08T13:23:33Z';
  assert.equal(app.formatUpdatedAt(sample, 'uk', 'UTC'), '8 груд. 2026 р., 13:23');
  assert.equal(app.formatUpdatedAt(sample, 'en', 'UTC'), 'Dec 8, 2026, 1:23 PM');
  assert.equal(app.formatUpdatedAt(sample, 'fr', 'UTC'), '8 déc. 2026, 13:23');
  assert.equal(app.formatUpdatedAt(sample, 'uk', 'Europe/Kyiv'), '8 груд. 2026 р., 15:23');
  assert.equal(app.formatUpdatedAt(sample, 'invalid', 'UTC'), '8 груд. 2026 р., 13:23');
  assert.ok(app.formatUpdatedAt(sample, 'en').length > 0);
  assert.equal(app.formatUpdatedAt(sample, 'en', 'Invalid/Timezone'), sample);

  // Invalid/empty inputs
  assert.equal(app.formatUpdatedAt(null, 'en'), '');
  assert.equal(app.formatUpdatedAt(undefined, 'en'), '');
  assert.equal(app.formatUpdatedAt('', 'en'), '');
  assert.equal(app.formatUpdatedAt('   ', 'en'), '');
  assert.equal(app.formatUpdatedAt('not-a-date', 'en'), '');
  assert.equal(app.formatUpdatedAt(12345, 'en'), '');
});
