// Official Pétanque Rules — Pure Vanilla JS Application
// Zero build step; works on both file:// and http://, and exports pure helpers for Node.js tests.
(function (root) {
  'use strict';

  var SUPPORTED_LANGS = ['uk', 'en', 'fr'];
  var DEFAULT_LANG = 'uk';
  var STORAGE_LANG_KEY = 'petanque_rules_lang';

  var I18N_KEY_MAP = {
    skipToContent: 'skipToContent',
    siteTitle: 'siteTitle',
    compare: 'compareToggle',
    tableOfContents: 'tocTitle',
    copyLink: 'copyLink',
    compareLanguages: 'compareSelectLanguages',
    previousArticle: 'prevArticle',
    nextArticle: 'nextArticle',
    sourceAttribution: 'sourceAttribution',
    developerAttribution: 'developerAttribution',
    lastUpdated: 'lastUpdated'
  };

  /* ==========================================================================
     Pure State & Helper Functions (exported for offline unit testing)
     ========================================================================== */

  function isValidLang(lang) {
    return typeof lang === 'string' && SUPPORTED_LANGS.indexOf(lang) !== -1;
  }

  function normalizeCompareLangs(langs, primaryLang) {
    var list = [];
    if (typeof langs === 'string') {
      list = langs.split(',');
    } else if (Array.isArray(langs)) {
      list = langs.slice();
    }

    var result = [];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).trim().toLowerCase();
      if (isValidLang(code) && result.indexOf(code) === -1) {
        result.push(code);
      }
    }

    if (result.length < 2 && isValidLang(primaryLang) && result.indexOf(primaryLang) === -1) {
      result.unshift(primaryLang);
    }

    for (var j = 0; j < SUPPORTED_LANGS.length && result.length < 2; j++) {
      if (result.indexOf(SUPPORTED_LANGS[j]) === -1) {
        result.push(SUPPORTED_LANGS[j]);
      }
    }

    return result;
  }

  function parseHash(hashStr) {
    var result = {
      lang: null,
      article: null,
      compare: null
    };

    if (typeof hashStr !== 'string') {
      return result;
    }

    var raw = hashStr.replace(/^#/, '').trim();
    if (!raw) {
      return result;
    }

    // Support shorthand like #article-6
    if (raw.indexOf('=') === -1) {
      result.article = decodeURIComponent(raw);
      return result;
    }

    var pairs = raw.split('&');
    for (var i = 0; i < pairs.length; i++) {
      var part = pairs[i];
      if (!part) continue;
      var eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      var key = decodeURIComponent(part.slice(0, eqIdx)).trim();
      var val = decodeURIComponent(part.slice(eqIdx + 1)).trim();

      if (key === 'lang' && isValidLang(val.toLowerCase())) {
        result.lang = val.toLowerCase();
      } else if (key === 'article' && val) {
        result.article = val;
      } else if (key === 'compare' && val) {
        var parsedCompare = val.split(',').map(function (c) {
          return c.trim().toLowerCase();
        }).filter(function (c, idx, arr) {
          return isValidLang(c) && arr.indexOf(c) === idx;
        });
        if (parsedCompare.length > 0) {
          result.compare = normalizeCompareLangs(parsedCompare, result.lang || DEFAULT_LANG);
        }
      }
    }

    return result;
  }

  function buildHash(params) {
    var p = params || {};
    var parts = [];
    var lang = isValidLang(p.lang) ? p.lang : DEFAULT_LANG;
    parts.push('lang=' + encodeURIComponent(lang));

    if (p.article) {
      parts.push('article=' + encodeURIComponent(String(p.article)));
    }

    if (Array.isArray(p.compare) && p.compare.length >= 2) {
      var normalized = normalizeCompareLangs(p.compare, lang);
      parts.push('compare=' + normalized.join(','));
    }

    return '#' + parts.join('&');
  }

  function filterArticles(articles, query, lang) {
    if (!Array.isArray(articles)) {
      return [];
    }
    var q = typeof query === 'string' ? query.trim().toLowerCase() : '';
    if (!q) {
      return articles.slice();
    }
    var activeLang = isValidLang(lang) ? lang : DEFAULT_LANG;

    return articles.filter(function (article) {
      if (!article) return false;
      var content = article[activeLang] || article[DEFAULT_LANG] || article.en || {};
      var haystack = [
        article.number || '',
        article.id || '',
        content.heading || '',
        content.title || '',
        content.text || ''
      ].join(' ').toLowerCase();

      return haystack.indexOf(q) !== -1;
    });
  }

  function getAdjacentArticleIds(articles, currentId) {
    if (!Array.isArray(articles) || articles.length === 0) {
      return { prev: null, next: null };
    }
    var idx = -1;
    for (var i = 0; i < articles.length; i++) {
      if (articles[i] && articles[i].id === currentId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return { prev: null, next: articles[0].id };
    }
    return {
      prev: idx > 0 ? articles[idx - 1].id : null,
      next: idx < articles.length - 1 ? articles[idx + 1].id : null
    };
  }

  function getArticleEyebrow(content) {
    if (!content || typeof content.heading !== 'string') {
      return '';
    }
    var heading = content.heading.trim();
    if (!heading) {
      return '';
    }
    var title = typeof content.title === 'string' ? content.title.trim() : '';
    if (title) {
      var normalizedHeading = heading.replace(/\.$/, '');
      var normalizedTitle = title.replace(/\.$/, '');
      if (normalizedTitle && normalizedHeading.length > normalizedTitle.length) {
        var suffixStart = normalizedHeading.length - normalizedTitle.length;
        if (normalizedHeading.slice(suffixStart) === normalizedTitle) {
          var prefix = normalizedHeading.slice(0, suffixStart).replace(/[\s.\-–—:]+$/, '');
          if (prefix) {
            return prefix;
          }
        }
      }
    }
    return heading;
  }

  function formatUpdatedAt(isoString, lang, timeZone) {
    if (typeof isoString !== 'string') {
      return '';
    }
    var trimmed = isoString.trim();
    if (!trimmed) {
      return '';
    }
    var date = new Date(trimmed);
    if (isNaN(date.getTime())) {
      return '';
    }
    var locale = isValidLang(lang) ? lang : DEFAULT_LANG;
    var options = {
      dateStyle: 'medium',
      timeStyle: 'short'
    };
    if (typeof timeZone === 'string' && timeZone.trim()) {
      options.timeZone = timeZone.trim();
    }
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
        return new Intl.DateTimeFormat(locale, options).format(date);
      }
    } catch (_err) {
      // Fall back to ISO string if locale/timezone formatting fails
    }
    return trimmed;
  }

  /* ==========================================================================
     Browser Application
     ========================================================================== */

  function readStoredLang() {
    try {
      var saved = root.localStorage && root.localStorage.getItem(STORAGE_LANG_KEY);
      return isValidLang(saved) ? saved : null;
    } catch (_err) {
      return null;
    }
  }

  function writeStoredLang(lang) {
    try {
      if (root.localStorage && isValidLang(lang)) {
        root.localStorage.setItem(STORAGE_LANG_KEY, lang);
      }
    } catch (_err) {
      // Ignore storage errors in restricted environments
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initApp() {
    if (typeof document === 'undefined') {
      return;
    }
    var rulesData = root.PETANQUE_RULES_DATA;
    var uiStrings = root.PETANQUE_UI_STRINGS;
    if (!rulesData || !Array.isArray(rulesData.articles) || rulesData.articles.length === 0) {
      return;
    }

    var articlesById = {};
    for (var i = 0; i < rulesData.articles.length; i++) {
      articlesById[rulesData.articles[i].id] = rulesData.articles[i];
    }

    var sectionsById = {};
    for (var s = 0; s < rulesData.sections.length; s++) {
      sectionsById[rulesData.sections[s].id] = rulesData.sections[s];
    }

    var defaultArticleId = rulesData.articles[0].id;

    // DOM elements
    var els = {
      menuToggle: document.getElementById('menu-toggle'),
      sidebar: document.getElementById('sidebar'),
      sidebarClose: document.getElementById('sidebar-close'),
      sidebarBackdrop: document.getElementById('sidebar-backdrop'),
      langBtns: document.querySelectorAll('#lang-switcher [data-lang]'),
      compareToggle: document.getElementById('compare-toggle'),
      compareBar: document.getElementById('compare-bar'),
      compareCheckboxes: document.querySelectorAll('[data-compare-lang]'),
      searchInput: document.getElementById('search-input'),
      searchClear: document.getElementById('search-clear'),
      searchStatus: document.getElementById('search-status'),
      tocNav: document.getElementById('toc-nav'),
      articleSectionLabel: document.getElementById('article-section-label'),
      copyLinkBtn: document.getElementById('copy-link-btn'),
      copyFeedback: document.getElementById('copy-feedback'),
      readerView: document.getElementById('reader-view'),
      compareView: document.getElementById('compare-view'),
      prevBtn: document.getElementById('prev-article-btn'),
      nextBtn: document.getElementById('next-article-btn'),
      footerUpdated: document.getElementById('footer-updated'),
      lastUpdatedTime: document.getElementById('last-updated-time'),
      mainContent: document.getElementById('main-content'),
      brandLink: document.querySelector('.brand-link')
    };

    // Initial state from hash -> localStorage -> default
    var initialHash = parseHash(root.location ? root.location.hash : '');
    var initialLang = initialHash.lang || readStoredLang() || DEFAULT_LANG;
    var initialArticle = (initialHash.article && articlesById[initialHash.article])
      ? initialHash.article
      : defaultArticleId;
    var initialCompareMode = Array.isArray(initialHash.compare) && initialHash.compare.length >= 2;
    var initialCompareLangs = initialCompareMode
      ? normalizeCompareLangs(initialHash.compare, initialLang)
      : normalizeCompareLangs([initialLang, initialLang === 'uk' ? 'en' : 'uk'], initialLang);

    var state = {
      lang: initialLang,
      articleId: initialArticle,
      compareMode: initialCompareMode,
      compareLangs: initialCompareLangs,
      searchQuery: '',
      sidebarOpen: false
    };

    var copyTimer = null;
    var suppressHashChange = false;

    function getStrings(lang) {
      var l = isValidLang(lang) ? lang : state.lang;
      return (uiStrings && uiStrings[l]) || (uiStrings && uiStrings.en) || {};
    }

    function syncHash(replace) {
      if (!root.location) return;
      var newHash = buildHash({
        lang: state.lang,
        article: state.articleId,
        compare: state.compareMode ? state.compareLangs : null
      });
      if (root.location.hash === newHash) return;

      suppressHashChange = true;
      try {
        if (replace && root.history && typeof root.history.replaceState === 'function') {
          root.history.replaceState(null, '', newHash);
        } else {
          root.location.hash = newHash;
        }
      } catch (_err) {
        root.location.hash = newHash;
      }
      setTimeout(function () {
        suppressHashChange = false;
      }, 0);
    }

    function setSidebarOpen(open) {
      state.sidebarOpen = Boolean(open);
      if (els.sidebar) {
        els.sidebar.classList.toggle('is-open', state.sidebarOpen);
        els.sidebar.setAttribute('data-open', state.sidebarOpen ? 'true' : 'false');
      }
      if (els.sidebarBackdrop) {
        els.sidebarBackdrop.hidden = !state.sidebarOpen;
      }
      if (els.menuToggle) {
        els.menuToggle.setAttribute('aria-expanded', state.sidebarOpen ? 'true' : 'false');
      }
    }

    function updateChromeI18n() {
      var t = getStrings(state.lang);
      document.documentElement.lang = state.lang;

      var article = articlesById[state.articleId];
      var articleContent = article && (article[state.lang] || article.en);
      var siteTitle = t.siteTitle || 'Official Pétanque Rules';
      if (articleContent && articleContent.title) {
        document.title = articleContent.heading + ' — ' + siteTitle;
      } else {
        document.title = siteTitle;
      }

      var i18nNodes = document.querySelectorAll('[data-i18n]');
      for (var n = 0; n < i18nNodes.length; n++) {
        var node = i18nNodes[n];
        var key = node.getAttribute('data-i18n');
        var mappedKey = I18N_KEY_MAP[key] || key;
        if (key === 'compare') {
          mappedKey = state.compareMode ? 'compareExit' : 'compareToggle';
        }
        if (t[mappedKey]) {
          node.textContent = t[mappedKey];
        }
      }

      if (els.searchInput && t.searchPlaceholder) {
        els.searchInput.placeholder = t.searchPlaceholder;
        els.searchInput.setAttribute('aria-label', t.searchPlaceholder);
      }
      if (els.searchClear && t.searchClear) {
        els.searchClear.setAttribute('aria-label', t.searchClear);
      }
      if (els.menuToggle && t.menuOpen) {
        els.menuToggle.setAttribute('aria-label', t.menuOpen);
      }
      if (els.sidebarClose && t.menuClose) {
        els.sidebarClose.setAttribute('aria-label', t.menuClose);
      }

      // Language switcher buttons
      for (var b = 0; b < els.langBtns.length; b++) {
        var btn = els.langBtns[b];
        var isSelected = btn.getAttribute('data-lang') === state.lang;
        btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        btn.classList.toggle('is-active', isSelected);
      }

      // Compare toggle button
      if (els.compareToggle) {
        els.compareToggle.setAttribute('aria-pressed', state.compareMode ? 'true' : 'false');
        els.compareToggle.classList.toggle('is-active', state.compareMode);
      }

      // Compare bar & checkboxes
      if (els.compareBar) {
        els.compareBar.hidden = !state.compareMode;
      }
      for (var c = 0; c < els.compareCheckboxes.length; c++) {
        var cb = els.compareCheckboxes[c];
        var cbLang = cb.getAttribute('data-compare-lang');
        cb.checked = state.compareLangs.indexOf(cbLang) !== -1;
      }

      // Last updated timestamp in footer (localized, visitor's local timezone)
      if (els.footerUpdated && els.lastUpdatedTime) {
        var updatedAt = rulesData.meta && rulesData.meta.updatedAt;
        var formattedUpdatedAt = formatUpdatedAt(updatedAt, state.lang);
        if (formattedUpdatedAt) {
          els.lastUpdatedTime.setAttribute('datetime', updatedAt);
          els.lastUpdatedTime.textContent = formattedUpdatedAt;
          els.footerUpdated.hidden = false;
        } else {
          els.lastUpdatedTime.removeAttribute('datetime');
          els.lastUpdatedTime.textContent = '';
          els.footerUpdated.hidden = true;
        }
      }
    }

    function renderToc() {
      if (!els.tocNav) return;
      var t = getStrings(state.lang);
      var filtered = filterArticles(rulesData.articles, state.searchQuery, state.lang);
      var filteredIds = {};
      for (var f = 0; f < filtered.length; f++) {
        filteredIds[filtered[f].id] = true;
      }

      // Update search clear & status
      var hasQuery = state.searchQuery.trim().length > 0;
      if (els.searchClear) {
        els.searchClear.hidden = !hasQuery;
      }
      if (els.searchStatus) {
        if (!hasQuery) {
          els.searchStatus.textContent = '';
        } else if (filtered.length === 0) {
          els.searchStatus.textContent = t.noResults || 'No articles matched your search.';
        } else {
          els.searchStatus.textContent = filtered.length + ' / ' + rulesData.articles.length;
        }
      }

      if (filtered.length === 0) {
        els.tocNav.innerHTML = '<p class="toc-empty">' +
          escapeHtml(t.noResults || 'No articles matched your search.') + '</p>';
        return;
      }

      var htmlParts = [];
      for (var secIdx = 0; secIdx < rulesData.sections.length; secIdx++) {
        var section = rulesData.sections[secIdx];
        var visibleArticleIds = section.articleIds.filter(function (id) {
          return Boolean(filteredIds[id]);
        });
        if (visibleArticleIds.length === 0) continue;

        var secTitle = (section.titles && (section.titles[state.lang] || section.titles.en)) || section.id;
        htmlParts.push('<div class="toc-section">');
        htmlParts.push('<h2 class="toc-section-title">' + escapeHtml(secTitle) + '</h2>');
        htmlParts.push('<ul class="toc-list">');

        for (var aIdx = 0; aIdx < visibleArticleIds.length; aIdx++) {
          var art = articlesById[visibleArticleIds[aIdx]];
          if (!art) continue;
          var content = art[state.lang] || art.en || {};
          var isActive = art.id === state.articleId;
          var href = buildHash({
            lang: state.lang,
            article: art.id,
            compare: state.compareMode ? state.compareLangs : null
          });
          htmlParts.push('<li class="toc-item">');
          htmlParts.push(
            '<a class="toc-link' + (isActive ? ' is-active' : '') + '"' +
            ' href="' + escapeHtml(href) + '"' +
            ' data-article-id="' + escapeHtml(art.id) + '"' +
            (isActive ? ' aria-current="page"' : '') + '>' +
            '<span class="toc-num">' + escapeHtml(art.number) + '</span>' +
            '<span class="toc-label">' + escapeHtml(content.title || content.heading || art.id) + '</span>' +
            '</a>'
          );
          htmlParts.push('</li>');
        }

        htmlParts.push('</ul></div>');
      }

      els.tocNav.innerHTML = htmlParts.join('');
    }

    function renderArticle() {
      var article = articlesById[state.articleId];
      if (!article) return;

      var section = sectionsById[article.sectionId];
      if (els.articleSectionLabel) {
        els.articleSectionLabel.textContent = (section && section.titles && (section.titles[state.lang] || section.titles.en)) || '';
      }

      if (state.compareMode) {
        if (els.readerView) els.readerView.hidden = true;
        if (els.compareView) {
          els.compareView.hidden = false;
          els.compareView.setAttribute('data-columns', String(state.compareLangs.length));

          var cards = [];
          for (var i = 0; i < state.compareLangs.length; i++) {
            var lang = state.compareLangs[i];
            var content = article[lang] || article.en || {};
            var langStrings = getStrings(lang);
            var langName = (langStrings.languages && langStrings.languages[lang]) || lang.toUpperCase();

            cards.push(
              '<article class="compare-card" lang="' + escapeHtml(lang) + '">' +
                '<header class="compare-card-header">' +
                  '<span class="lang-badge lang-badge--' + escapeHtml(lang) + '">' + escapeHtml(lang.toUpperCase()) + '</span>' +
                  '<span class="compare-card-lang">' + escapeHtml(langName) + '</span>' +
                '</header>' +
                '<span class="article-eyebrow">' + escapeHtml(getArticleEyebrow(content)) + '</span>' +
                '<h2 class="compare-card-title">' + escapeHtml(content.title || '') + '</h2>' +
                '<div class="article-body">' + (content.html || '') + '</div>' +
              '</article>'
            );
          }
          els.compareView.innerHTML = cards.join('');
        }
      } else {
        if (els.compareView) els.compareView.hidden = true;
        if (els.readerView) {
          els.readerView.hidden = false;
          var activeContent = article[state.lang] || article.en || {};
          els.readerView.setAttribute('lang', state.lang);
          els.readerView.innerHTML =
            '<span class="article-eyebrow">' + escapeHtml(getArticleEyebrow(activeContent)) + '</span>' +
            '<h1 class="article-title">' + escapeHtml(activeContent.title || '') + '</h1>' +
            '<div class="article-body">' + (activeContent.html || '') + '</div>';
        }
      }

      // Pagination buttons
      var adj = getAdjacentArticleIds(rulesData.articles, state.articleId);
      if (els.prevBtn) {
        els.prevBtn.disabled = !adj.prev;
        var prevTitleEl = els.prevBtn.querySelector('.pagination-title');
        if (prevTitleEl) {
          if (adj.prev && articlesById[adj.prev]) {
            var prevArt = articlesById[adj.prev];
            var prevContent = prevArt[state.lang] || prevArt.en || {};
            prevTitleEl.textContent = prevArt.number + '. ' + (prevContent.title || '');
          } else {
            prevTitleEl.textContent = '';
          }
        }
      }
      if (els.nextBtn) {
        els.nextBtn.disabled = !adj.next;
        var nextTitleEl = els.nextBtn.querySelector('.pagination-title');
        if (nextTitleEl) {
          if (adj.next && articlesById[adj.next]) {
            var nextArt = articlesById[adj.next];
            var nextContent = nextArt[state.lang] || nextArt.en || {};
            nextTitleEl.textContent = nextArt.number + '. ' + (nextContent.title || '');
          } else {
            nextTitleEl.textContent = '';
          }
        }
      }
    }

    function renderAll() {
      updateChromeI18n();
      renderToc();
      renderArticle();
    }

    function navigateToArticle(articleId, options) {
      if (!articlesById[articleId]) return;
      var opts = options || {};
      state.articleId = articleId;
      if (state.sidebarOpen) {
        setSidebarOpen(false);
      }
      renderAll();
      if (!opts.skipHash) {
        syncHash(Boolean(opts.replaceHash));
      }
      if (!opts.skipScroll && typeof root.scrollTo === 'function') {
        root.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    function setLanguage(lang) {
      if (!isValidLang(lang) || lang === state.lang) return;
      state.lang = lang;
      writeStoredLang(lang);
      renderAll();
      syncHash(false);
    }

    function toggleCompareMode() {
      state.compareMode = !state.compareMode;
      if (state.compareMode) {
        state.compareLangs = normalizeCompareLangs(state.compareLangs, state.lang);
      }
      renderAll();
      syncHash(false);
    }

    function copyDeepLink() {
      var t = getStrings(state.lang);
      var url = root.location ? root.location.href : '';

      function showFeedback() {
        if (!els.copyFeedback) return;
        els.copyFeedback.textContent = t.linkCopied || 'Link copied';
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          els.copyFeedback.textContent = '';
        }, 2000);
      }

      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(url).then(showFeedback, fallbackCopy);
      } else {
        fallbackCopy();
      }

      function fallbackCopy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = url;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          showFeedback();
        } catch (_err) {
          // Clipboard unavailable
        }
      }
    }

    /* ========================================================================
       Event Listeners
       ======================================================================== */

    // Language switcher
    for (var l = 0; l < els.langBtns.length; l++) {
      els.langBtns[l].addEventListener('click', function (e) {
        var lang = e.currentTarget.getAttribute('data-lang');
        setLanguage(lang);
      });
    }

    // Compare toggle
    if (els.compareToggle) {
      els.compareToggle.addEventListener('click', toggleCompareMode);
    }

    // Compare language checkboxes (enforce at least 2 selected)
    for (var k = 0; k < els.compareCheckboxes.length; k++) {
      els.compareCheckboxes[k].addEventListener('change', function (e) {
        var cb = e.currentTarget;
        var selected = [];
        for (var j = 0; j < els.compareCheckboxes.length; j++) {
          if (els.compareCheckboxes[j].checked) {
            selected.push(els.compareCheckboxes[j].getAttribute('data-compare-lang'));
          }
        }
        if (selected.length < 2) {
          cb.checked = true;
          return;
        }
        state.compareLangs = normalizeCompareLangs(selected, state.lang);
        renderArticle();
        syncHash(false);
      });
    }

    // TOC click delegation
    if (els.tocNav) {
      els.tocNav.addEventListener('click', function (e) {
        var link = e.target.closest ? e.target.closest('a[data-article-id]') : null;
        if (!link) return;
        e.preventDefault();
        navigateToArticle(link.getAttribute('data-article-id'));
      });
    }

    // Brand link -> first article
    if (els.brandLink) {
      els.brandLink.addEventListener('click', function (e) {
        e.preventDefault();
        navigateToArticle(defaultArticleId);
      });
    }

    // Pagination buttons
    if (els.prevBtn) {
      els.prevBtn.addEventListener('click', function () {
        var adj = getAdjacentArticleIds(rulesData.articles, state.articleId);
        if (adj.prev) navigateToArticle(adj.prev);
      });
    }
    if (els.nextBtn) {
      els.nextBtn.addEventListener('click', function () {
        var adj = getAdjacentArticleIds(rulesData.articles, state.articleId);
        if (adj.next) navigateToArticle(adj.next);
      });
    }

    // Search input & clear
    if (els.searchInput) {
      els.searchInput.addEventListener('input', function (e) {
        state.searchQuery = e.target.value || '';
        renderToc();
      });
    }
    if (els.searchClear) {
      els.searchClear.addEventListener('click', function () {
        state.searchQuery = '';
        if (els.searchInput) {
          els.searchInput.value = '';
          els.searchInput.focus();
        }
        renderToc();
      });
    }

    // Copy link
    if (els.copyLinkBtn) {
      els.copyLinkBtn.addEventListener('click', copyDeepLink);
    }

    // Mobile sidebar drawer
    if (els.menuToggle) {
      els.menuToggle.addEventListener('click', function () {
        setSidebarOpen(!state.sidebarOpen);
      });
    }
    if (els.sidebarClose) {
      els.sidebarClose.addEventListener('click', function () {
        setSidebarOpen(false);
      });
    }
    if (els.sidebarBackdrop) {
      els.sidebarBackdrop.addEventListener('click', function () {
        setSidebarOpen(false);
      });
    }

    // Keyboard shortcuts (Escape closes sidebar; ArrowLeft / ArrowRight navigate articles)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.sidebarOpen) {
        setSidebarOpen(false);
        return;
      }
      var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        var prevAdj = getAdjacentArticleIds(rulesData.articles, state.articleId);
        if (prevAdj.prev) navigateToArticle(prevAdj.prev);
      } else if (e.key === 'ArrowRight') {
        var nextAdj = getAdjacentArticleIds(rulesData.articles, state.articleId);
        if (nextAdj.next) navigateToArticle(nextAdj.next);
      }
    });

    // Hash change listener
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('hashchange', function () {
        if (suppressHashChange) return;
        var parsed = parseHash(root.location ? root.location.hash : '');
        if (parsed.lang && isValidLang(parsed.lang)) {
          state.lang = parsed.lang;
          writeStoredLang(parsed.lang);
        }
        if (parsed.article && articlesById[parsed.article]) {
          state.articleId = parsed.article;
        }
        if (Array.isArray(parsed.compare) && parsed.compare.length >= 2) {
          state.compareMode = true;
          state.compareLangs = normalizeCompareLangs(parsed.compare, state.lang);
        } else {
          state.compareMode = false;
        }
        renderAll();
      });
    }

    // Initial render & normalize URL hash
    renderAll();
    syncHash(true);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }

  var exported = {
    SUPPORTED_LANGS: SUPPORTED_LANGS,
    parseHash: parseHash,
    buildHash: buildHash,
    filterArticles: filterArticles,
    getAdjacentArticleIds: getAdjacentArticleIds,
    getArticleEyebrow: getArticleEyebrow,
    formatUpdatedAt: formatUpdatedAt,
    normalizeCompareLangs: normalizeCompareLangs
  };

  if (typeof root !== 'undefined') {
    root.PETANQUE_APP = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
