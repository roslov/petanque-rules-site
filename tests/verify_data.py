#!/usr/bin/env python3
"""Offline automated verification suite for multilingual pétanque rules data."""

import json
import os
import re
import subprocess
import sys
import unittest
from html.parser import HTMLParser

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from scripts.fetch_rules import markdown_to_html
RULES_JSON_PATH = os.path.join(REPO_ROOT, "data", "rules.json")
RULES_DATA_JS_PATH = os.path.join(REPO_ROOT, "data", "rules-data.js")
UI_STRINGS_JS_PATH = os.path.join(REPO_ROOT, "data", "ui-strings.js")

EXPECTED_LANGUAGES = ["uk", "en", "fr"]
EXPECTED_SECTION_COUNT = 6
EXPECTED_ARTICLE_IDS = (
    ["article-1", "article-2", "article-2a"]
    + [f"article-{i}" for i in range(3, 21)]
    + ["article-20a"]
    + [f"article-{i}" for i in range(21, 44)]
)
EXPECTED_ARTICLE_COUNT = 45


class TestRulesDataIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not os.path.isfile(RULES_JSON_PATH):
            raise FileNotFoundError(f"Missing {RULES_JSON_PATH}")
        with open(RULES_JSON_PATH, "r", encoding="utf-8") as fh:
            cls.data = json.load(fh)

    def test_meta_fields(self):
        meta = self.data.get("meta")
        self.assertIsInstance(meta, dict)
        self.assertEqual(meta.get("languages"), EXPECTED_LANGUAGES)
        self.assertEqual(meta.get("sectionCount"), EXPECTED_SECTION_COUNT)
        self.assertEqual(meta.get("articleCount"), EXPECTED_ARTICLE_COUNT)
        self.assertIn("roslov/petanque-rules", meta.get("source", ""))
        titles = meta.get("titles", {})
        for lang in EXPECTED_LANGUAGES:
            self.assertIsInstance(titles.get(lang), str)
            self.assertTrue(titles[lang].strip(), f"Empty meta.titles[{lang}]")

    def test_sections_and_article_coverage(self):
        sections = self.data.get("sections")
        articles = self.data.get("articles")
        self.assertIsInstance(sections, list)
        self.assertIsInstance(articles, list)
        self.assertEqual(len(sections), EXPECTED_SECTION_COUNT)
        self.assertEqual(len(articles), EXPECTED_ARTICLE_COUNT)

        article_ids_in_order = [a.get("id") for a in articles]
        self.assertEqual(article_ids_in_order, EXPECTED_ARTICLE_IDS)

        article_id_set = set(article_ids_in_order)
        seen_in_sections = []
        section_ids = set()

        for section in sections:
            sec_id = section.get("id")
            self.assertTrue(sec_id, "Section missing id")
            self.assertNotIn(sec_id, section_ids, f"Duplicate section id: {sec_id}")
            section_ids.add(sec_id)

            sec_titles = section.get("titles", {})
            for lang in EXPECTED_LANGUAGES:
                self.assertIsInstance(sec_titles.get(lang), str)
                self.assertTrue(
                    sec_titles[lang].strip(),
                    f"Empty title for section {sec_id} in {lang}",
                )

            sec_article_ids = section.get("articleIds", [])
            self.assertIsInstance(sec_article_ids, list)
            self.assertGreater(len(sec_article_ids), 0, f"Empty section {sec_id}")
            for aid in sec_article_ids:
                self.assertIn(aid, article_id_set, f"Unknown articleId {aid} in {sec_id}")
                seen_in_sections.append(aid)

        self.assertEqual(
            len(seen_in_sections),
            len(set(seen_in_sections)),
            "Duplicate articleIds across sections",
        )
        self.assertEqual(
            seen_in_sections,
            EXPECTED_ARTICLE_IDS,
            "Section articleIds do not cover all 45 articles in expected order",
        )

    def test_articles_multilingual_parity_and_sanitization(self):
        section_ids = {s["id"] for s in self.data["sections"]}
        script_re = re.compile(r"<\s*script\b", re.IGNORECASE)

        for article in self.data["articles"]:
            aid = article.get("id")
            self.assertTrue(aid, "Article missing id")
            self.assertTrue(article.get("number"), f"Article {aid} missing number")
            self.assertIn(
                article.get("sectionId"),
                section_ids,
                f"Article {aid} has invalid sectionId",
            )

            for lang in EXPECTED_LANGUAGES:
                content = article.get(lang)
                self.assertIsInstance(content, dict, f"Article {aid} missing {lang}")
                for field in ("heading", "title", "html", "text"):
                    val = content.get(field)
                    self.assertIsInstance(
                        val, str, f"Article {aid}.{lang}.{field} is not a string"
                    )
                    self.assertTrue(
                        val.strip(), f"Article {aid}.{lang}.{field} is empty"
                    )
                self.assertIsNone(
                    script_re.search(content["html"]),
                    f"Article {aid}.{lang}.html contains forbidden <script tag",
                )

    def test_js_data_bundles_syntax_and_parity(self):
        for path in (RULES_DATA_JS_PATH, UI_STRINGS_JS_PATH):
            self.assertTrue(os.path.isfile(path), f"Missing {path}")
            proc = subprocess.run(
                ["node", "--check", path],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(
                proc.returncode,
                0,
                f"Syntax check failed for {path}: {proc.stderr}",
            )

        # Verify rules-data.js exports match rules.json counts and ui-strings.js key parity
        node_script = r"""
const rulesData = require(process.argv[1]);
const uiStrings = require(process.argv[2]);
const out = {
  rulesSections: Array.isArray(rulesData.sections) ? rulesData.sections.length : -1,
  rulesArticles: Array.isArray(rulesData.articles) ? rulesData.articles.length : -1,
  uiLangs: Object.keys(uiStrings),
  uiKeysByLang: {},
  uiLangSubkeysByLang: {},
  emptyValues: []
};
for (const lang of Object.keys(uiStrings)) {
  const obj = uiStrings[lang];
  out.uiKeysByLang[lang] = Object.keys(obj).sort();
  out.uiLangSubkeysByLang[lang] = obj.languages ? Object.keys(obj.languages).sort() : [];
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && !v.trim()) out.emptyValues.push(`${lang}.${k}`);
  }
}
process.stdout.write(JSON.stringify(out));
"""
        proc = subprocess.run(
            ["node", "-e", node_script, RULES_DATA_JS_PATH, UI_STRINGS_JS_PATH],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, f"Node inspection failed: {proc.stderr}")
        info = json.loads(proc.stdout)

        self.assertEqual(info["rulesSections"], EXPECTED_SECTION_COUNT)
        self.assertEqual(info["rulesArticles"], EXPECTED_ARTICLE_COUNT)
        self.assertEqual(sorted(info["uiLangs"]), sorted(EXPECTED_LANGUAGES))
        self.assertEqual(info["emptyValues"], [])

        uk_keys = info["uiKeysByLang"]["uk"]
        self.assertGreater(len(uk_keys), 0)
        for lang in EXPECTED_LANGUAGES:
            self.assertEqual(
                info["uiKeysByLang"][lang],
                uk_keys,
                f"ui-strings.js key mismatch for {lang}",
            )
            self.assertEqual(
                info["uiLangSubkeysByLang"][lang],
                sorted(EXPECTED_LANGUAGES),
                f"ui-strings.js languages subkey mismatch for {lang}",
            )

    def test_nested_lists_and_balanced_list_tags(self):
        class ListTagChecker(HTMLParser):
            def __init__(self):
                super().__init__()
                self.stack = []
                self.errors = []
                self.has_nested_list_in_li = False

            def handle_starttag(self, tag, attrs):
                if tag in ("ul", "ol", "li"):
                    if tag in ("ul", "ol") and "li" in self.stack:
                        self.has_nested_list_in_li = True
                    self.stack.append(tag)

            def handle_endtag(self, tag):
                if tag in ("ul", "ol", "li"):
                    if not self.stack or self.stack[-1] != tag:
                        self.errors.append(f"Mismatched closing </{tag}> (stack={self.stack})")
                    else:
                        self.stack.pop()

        expected_nested = {
            ("article-7", "uk"),
            ("article-7", "en"),
            ("article-20a", "uk"),
            ("article-20a", "en"),
            ("article-20a", "fr"),
            ("article-36", "uk"),
            ("article-36", "en"),
            ("article-36", "fr"),
        }
        for article in self.data["articles"]:
            aid = article["id"]
            for lang in EXPECTED_LANGUAGES:
                html_str = article[lang]["html"]
                checker = ListTagChecker()
                checker.feed(html_str)
                checker.close()
                self.assertEqual(
                    checker.errors,
                    [],
                    f"Unbalanced list tags in {aid}.{lang}: {checker.errors}",
                )
                self.assertEqual(
                    checker.stack,
                    [],
                    f"Unclosed list tags in {aid}.{lang}: {checker.stack}",
                )
                if (aid, lang) in expected_nested:
                    self.assertTrue(
                        checker.has_nested_list_in_li,
                        f"Expected nested <ul>/<ol> inside <li> in {aid}.{lang}",
                    )


class TestMarkdownToHtmlNestedLists(unittest.TestCase):
    def test_ul_nested_inside_ol_preserves_ol_continuity(self):
        md = (
            "1. First item:\n"
            "    - Sub A\n"
            "    - Sub B\n"
            "2. Second item\n"
        )
        out = markdown_to_html(md)
        self.assertEqual(
            out,
            "<ol><li>First item:<ul><li>Sub A</li><li>Sub B</li></ul></li><li>Second item</li></ol>",
        )

    def test_ol_nested_inside_ul(self):
        md = (
            "- Outer one:\n"
            "  1. Inner one\n"
            "  2. Inner two\n"
            "- Outer two\n"
        )
        out = markdown_to_html(md)
        self.assertEqual(
            out,
            "<ul><li>Outer one:<ol><li>Inner one</li><li>Inner two</li></ol></li><li>Outer two</li></ul>",
        )

    def test_multilevel_nested_lists(self):
        md = (
            "- Level 1\n"
            "  - Level 2\n"
            "    - Level 3a\n"
            "    - Level 3b\n"
            "  - Level 2b\n"
            "- Level 1b\n"
        )
        out = markdown_to_html(md)
        self.assertEqual(
            out,
            "<ul><li>Level 1<ul><li>Level 2<ul><li>Level 3a</li><li>Level 3b</li></ul></li>"
            "<li>Level 2b</li></ul></li><li>Level 1b</li></ul>",
        )

    def test_continuation_lines_and_paragraphs_inside_li(self):
        md = (
            "1. First item\n"
            "   continued on next line.\n"
            "\n"
            "    Second paragraph inside item 1.\n"
            "\n"
            "2. Second item\n"
        )
        out = markdown_to_html(md)
        self.assertEqual(
            out,
            "<ol><li>First item continued on next line.<p>Second paragraph inside item 1.</p></li>"
            "<li>Second item</li></ol>",
        )

    def test_ol_start_attribute_after_unindented_interruption(self):
        md = (
            "1. First\n"
            "\n"
            "Interrupting paragraph.\n"
            "\n"
            "3. Third\n"
            "4. Fourth\n"
        )
        out = markdown_to_html(md)
        self.assertEqual(
            out,
            "<ol><li>First</li></ol>\n<p>Interrupting paragraph.</p>\n"
            '<ol start="3"><li>Third</li><li>Fourth</li></ol>',
        )

    def test_html_escaping_inline_markdown_and_blockquote(self):
        md = (
            "> A **bold** quote with <script>alert(1)</script>\n"
            "\n"
            "- Item with *italic* and `code`\n"
        )
        out = markdown_to_html(md)
        self.assertIn("<blockquote><p>A <strong>bold</strong> quote with &lt;script&gt;alert(1)&lt;/script&gt;</p></blockquote>", out)
        self.assertIn("<ul><li>Item with <em>italic</em> and <code>code</code></li></ul>", out)


if __name__ == "__main__":
    loader = unittest.defaultTestLoader
    suite = unittest.TestSuite(
        [
            loader.loadTestsFromTestCase(TestRulesDataIntegrity),
            loader.loadTestsFromTestCase(TestMarkdownToHtmlNestedLists),
        ]
    )
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    sys.exit(0 if result.wasSuccessful() else 1)
