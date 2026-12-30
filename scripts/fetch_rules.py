#!/usr/bin/env python3
"""Fetch and structure UK/EN/FR Petanque rules from roslov/petanque-rules.

Uses only the Python 3 standard library. Generates:
  - data/rules.json
  - data/rules-data.js
"""

from __future__ import annotations

import html
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_URL = "https://github.com/roslov/petanque-rules"
RAW_BASE = "https://raw.githubusercontent.com/roslov/petanque-rules/main/"
SOURCES = {
    "uk": "Petanque-Rules-UKR.md",
    "en": "Petanque-Rules-ENG.md",
    "fr": "Petanque-Rules-FRA.md",
}
LANGUAGES = ["uk", "en", "fr"]

SOURCES_SECTION_TITLES = {
    "uk": "Джерела",
    "en": "Sources",
    "fr": "Sources",
}
SOURCES_ARTICLE_META = {
    "uk": {"heading": "Джерела", "title": "Джерела та затвердження правил"},
    "en": {"heading": "Sources", "title": "Sources & Ratification"},
    "fr": {"heading": "Sources", "title": "Sources et validation"},
}

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"


def fetch_markdown(filename: str) -> str:
    url = RAW_BASE + filename
    req = urllib.request.Request(url, headers={"User-Agent": "petanque-rules-fetcher/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8")


def normalize_article_number(raw_heading: str) -> tuple[str, str]:
    """Extract canonical article number (e.g. '2a', '20a', '43') and clean title."""
    # Examples:
    #   "Стаття 2а. Покарання за невідповідні кулі"
    #   "Article 2a. Penalties for non-compliant boules"
    #   "Article 2 bis. Sanctions pour boules non-conformes"
    #   "Article 20 bis. Boule tirée ou frappée"
    m = re.match(
        r"^(?:Стаття|Article)\s+(\d+)(?:\s*(?:bis|[aа]))?\s*[.\-–—:]\s*(.+?)\s*$",
        raw_heading.strip(),
        flags=re.IGNORECASE,
    )
    if not m:
        raise ValueError(f"Unrecognized article heading format: {raw_heading!r}")

    base_num = m.group(1)
    title = m.group(2).strip().rstrip(".")
    # Detect 'a' / Cyrillic 'а' / 'bis' suffix
    suffix_match = re.match(
        r"^(?:Стаття|Article)\s+\d+(?:\s*(bis|[aа]))\s*[.\-–—:]",
        raw_heading.strip(),
        flags=re.IGNORECASE,
    )
    suffix = "a" if suffix_match else ""
    number = f"{base_num}{suffix}"
    return number, title


def normalize_anchor(href: str) -> str:
    """Convert internal GitHub markdown anchors to canonical #article-<num> links."""
    if href.startswith("#"):
        m = re.match(r"^#(?:стаття|article)-(\d+)(?:-(?:bis|[aа])|([aа]))?(?:-|$)", href, flags=re.IGNORECASE)
        if m:
            num = m.group(1)
            has_suffix = bool(
                re.match(r"^#(?:стаття|article)-\d+(?:-(?:bis|[aа])|[aа])(?:-|$)", href, flags=re.IGNORECASE)
            )
            return f"#article-{num}{'a' if has_suffix else ''}"
        return "#"
    if href.startswith(("https://", "http://")):
        return href
    return "#"


def _linkify_bare_urls(html_fragment: str) -> str:
    """Convert bare http(s) URLs outside <a>/<code>/HTML tags into clickable links."""
    parts = re.split(r"(<a\b[^>]*>.*?</a>|<code\b[^>]*>.*?</code>|<[^>]+>)", html_fragment, flags=re.IGNORECASE | re.DOTALL)

    def _bare_url_repl(match: re.Match[str]) -> str:
        url = match.group(0)
        trailing = ""
        while url:
            if url[-1] in ".,;:!?":
                trailing = url[-1] + trailing
                url = url[:-1]
            elif url[-1] == ")" and url.count(")") > url.count("("):
                trailing = ")" + trailing
                url = url[:-1]
            elif url[-1] == "]" and url.count("]") > url.count("["):
                trailing = "]" + trailing
                url = url[:-1]
            else:
                break
        if not url:
            return match.group(0)
        return f'<a href="{url}" target="_blank" rel="noopener noreferrer">{url}</a>{trailing}'

    for idx in range(0, len(parts), 2):
        parts[idx] = re.sub(r"https?://[^\s<>\"']+", _bare_url_repl, parts[idx])
    return "".join(parts)


def render_inline_html(text: str) -> str:
    """Escape HTML and render safe inline markdown (links, bare URLs, bold, italic, code)."""
    escaped = html.escape(text, quote=True)

    # Inline code: `code`
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)

    # Markdown links: [label](url)
    def _link_repl(match: re.Match[str]) -> str:
        label = match.group(1)
        raw_href = html.unescape(match.group(2)).strip()
        safe_href = html.escape(normalize_anchor(raw_href), quote=True)
        if safe_href.startswith(("https://", "http://")):
            return f'<a href="{safe_href}" target="_blank" rel="noopener noreferrer">{label}</a>'
        return f'<a href="{safe_href}" class="article-ref">{label}</a>'

    escaped = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", _link_repl, escaped)

    # Bold: **text**
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)

    # Italic: *text* (avoid matching inside already-rendered tags)
    escaped = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", escaped)

    # Bare URLs: https://... or http://...
    escaped = _linkify_bare_urls(escaped)

    return escaped


def _leading_indent(line: str) -> int:
    """Return leading indentation width in spaces (expanding tabs to 4 spaces)."""
    expanded = line.expandtabs(4)
    return len(expanded) - len(expanded.lstrip(" "))


def markdown_to_html(md_text: str) -> str:
    """Convert article markdown body into clean, sanitized HTML with nested list support."""
    lines = md_text.splitlines()
    blocks: list[str] = []
    para_lines: list[str] = []
    quote_lines: list[str] = []
    # Stack of open lists: each entry is {"type": "ul"|"ol", "indent": int, "start": int, "items": list[dict]}
    # Each item is {"text": str, "blocks": list[str], "cont_para": list[str]}
    list_stack: list[dict[str, Any]] = []
    pending_blank = False

    ul_re = re.compile(r"^(\s*)[-*+]\s+(.+)$")
    ol_re = re.compile(r"^(\s*)(\d+)[.)]\s+(.+)$")

    def flush_para() -> None:
        if para_lines:
            joined = " ".join(l.strip() for l in para_lines)
            blocks.append(f"<p>{render_inline_html(joined)}</p>")
            para_lines.clear()

    def flush_quote() -> None:
        if quote_lines:
            joined = " ".join(l.strip() for l in quote_lines)
            blocks.append(f"<blockquote><p>{render_inline_html(joined)}</p></blockquote>")
            quote_lines.clear()

    def flush_item_cont_para(item: dict[str, Any]) -> None:
        if item["cont_para"]:
            joined = " ".join(item["cont_para"])
            item["blocks"].append(f"<p>{render_inline_html(joined)}</p>")
            item["cont_para"].clear()

    def render_list(lst: dict[str, Any]) -> str:
        rendered_items: list[str] = []
        for item in lst["items"]:
            flush_item_cont_para(item)
            inner = render_inline_html(item["text"])
            if item["blocks"]:
                inner += "".join(item["blocks"])
            rendered_items.append(f"<li>{inner}</li>")
        tag = lst["type"]
        if tag == "ol" and lst["start"] > 1:
            return f'<ol start="{lst["start"]}">{"".join(rendered_items)}</ol>'
        return f"<{tag}>{''.join(rendered_items)}</{tag}>"

    def pop_list() -> None:
        lst = list_stack.pop()
        rendered = render_list(lst)
        if list_stack and list_stack[-1]["items"]:
            parent_item = list_stack[-1]["items"][-1]
            flush_item_cont_para(parent_item)
            parent_item["blocks"].append(rendered)
        else:
            blocks.append(rendered)

    def flush_all_lists() -> None:
        nonlocal pending_blank
        while list_stack:
            pop_list()
        pending_blank = False

    def next_non_blank_line(start_idx: int) -> str | None:
        for j in range(start_idx, len(lines)):
            if lines[j].strip():
                return lines[j].rstrip()
        return None

    for idx, raw_line in enumerate(lines):
        line = raw_line.rstrip()
        stripped = line.strip()

        if not stripped:
            flush_para()
            flush_quote()
            if list_stack:
                nxt = next_non_blank_line(idx + 1)
                if nxt is not None:
                    nxt_indent = _leading_indent(nxt)
                    nxt_is_list = bool(ul_re.match(nxt) or ol_re.match(nxt))
                    if nxt_is_list and nxt_indent >= list_stack[0]["indent"]:
                        pending_blank = True
                        continue
                    if not nxt_is_list and not nxt.lstrip().startswith(">") and nxt_indent > list_stack[0]["indent"]:
                        pending_blank = True
                        continue
                flush_all_lists()
            continue

        # Blockquote
        if stripped.startswith(">"):
            flush_para()
            flush_all_lists()
            quote_lines.append(stripped.lstrip(">").strip())
            continue

        # Unordered or ordered list item
        ul_match = ul_re.match(line)
        ol_match = ol_re.match(line) if not ul_match else None
        if ul_match or ol_match:
            flush_para()
            flush_quote()
            indent = _leading_indent(line)
            if ul_match:
                item_type = "ul"
                item_start = 1
                item_text = ul_match.group(2).strip()
            else:
                assert ol_match is not None
                item_type = "ol"
                item_start = int(ol_match.group(2))
                item_text = ol_match.group(3).strip()

            # Close any lists deeper than current indent
            while list_stack and indent < list_stack[-1]["indent"]:
                pop_list()

            if list_stack and indent == list_stack[-1]["indent"]:
                if list_stack[-1]["type"] != item_type:
                    pop_list()
                    list_stack.append({"type": item_type, "indent": indent, "start": item_start, "items": []})
            elif not list_stack or indent > list_stack[-1]["indent"]:
                list_stack.append({"type": item_type, "indent": indent, "start": item_start, "items": []})

            list_stack[-1]["items"].append({"text": item_text, "blocks": [], "cont_para": []})
            pending_blank = False
            continue

        # Continuation line or continuation paragraph for an open list item
        if list_stack:
            indent = _leading_indent(line)
            if indent > list_stack[0]["indent"]:
                # Pop any deeper sub-lists if this continuation belongs to an outer list item
                while len(list_stack) > 1 and indent <= list_stack[-1]["indent"]:
                    pop_list()
                current_item = list_stack[-1]["items"][-1]
                if pending_blank:
                    flush_item_cont_para(current_item)
                    current_item["cont_para"].append(stripped)
                    pending_blank = False
                elif current_item["cont_para"]:
                    current_item["cont_para"].append(stripped)
                else:
                    current_item["text"] += " " + stripped
                continue
            flush_all_lists()

        flush_quote()
        para_lines.append(stripped)

    flush_para()
    flush_all_lists()
    flush_quote()
    return "\n".join(blocks)


def html_to_plain_text(html_content: str) -> str:
    """Strip HTML tags and normalize whitespace for offline search indexing."""
    text = re.sub(r"</(?:p|li|blockquote|div|br)>", "\n", html_content)
    text = re.sub(r"<[^>]+>", "", text)
    text = html.unescape(text)
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def parse_document(md_text: str, lang: str = "en") -> dict[str, Any]:
    """Parse a single language markdown file into title, sections, and articles."""
    doc_title = ""
    sections: list[dict[str, Any]] = []
    articles: list[dict[str, Any]] = []

    current_section_idx = 0
    current_article: dict[str, Any] | None = None
    body_lines: list[str] = []
    sources_md: str = ""

    def finalize_article(extract_trailing_sources: bool = False) -> None:
        nonlocal current_article, sources_md
        if current_article is not None:
            article_lines = list(body_lines)
            if extract_trailing_sources:
                hr_idx = None
                for i, bline in enumerate(article_lines):
                    if re.match(r"^\s*---+\s*$", bline):
                        hr_idx = i
                        break
                if hr_idx is not None:
                    trailing = "\n".join(article_lines[hr_idx + 1 :]).strip()
                    if trailing:
                        article_lines = article_lines[:hr_idx]
                        sources_md = trailing

            raw_body = "\n".join(article_lines).strip()
            rendered_html = markdown_to_html(raw_body)
            plain_text = html_to_plain_text(rendered_html)
            current_article["html"] = rendered_html
            current_article["text"] = plain_text
            articles.append(current_article)
            current_article = None
            body_lines.clear()

    for line in md_text.splitlines():
        if line.startswith("# ") and not doc_title:
            doc_title = line[2:].strip()
            continue

        if line.startswith("## "):
            finalize_article()
            current_section_idx += 1
            sections.append(
                {
                    "order": current_section_idx,
                    "title": line[3:].strip(),
                    "articleIds": [],
                }
            )
            continue

        if line.startswith("### "):
            finalize_article()
            heading = line[4:].strip()
            number, title = normalize_article_number(heading)
            article_id = f"article-{number}"
            if not sections:
                raise ValueError(f"Found article {article_id} before any H2 section")
            sections[-1]["articleIds"].append(article_id)
            current_article = {
                "id": article_id,
                "number": number,
                "sectionId": f"section-{current_section_idx}",
                "heading": heading,
                "title": title,
            }
            continue

        if current_article is not None:
            body_lines.append(line)

    finalize_article(extract_trailing_sources=True)

    if sources_md:
        current_section_idx += 1
        sources_section_id = f"section-{current_section_idx}"
        sections.append(
            {
                "order": current_section_idx,
                "title": SOURCES_SECTION_TITLES.get(lang, "Sources"),
                "articleIds": ["sources"],
            }
        )
        sources_html = markdown_to_html(sources_md)
        sources_text = html_to_plain_text(sources_html)
        meta = SOURCES_ARTICLE_META.get(lang, SOURCES_ARTICLE_META["en"])
        articles.append(
            {
                "id": "sources",
                "number": "§",
                "sectionId": sources_section_id,
                "heading": meta["heading"],
                "title": meta["title"],
                "html": sources_html,
                "text": sources_text,
            }
        )

    return {
        "title": doc_title,
        "sections": sections,
        "articles": articles,
    }


def build_dataset(updated_at: str | None = None) -> dict[str, Any]:
    parsed: dict[str, dict[str, Any]] = {}
    for lang in LANGUAGES:
        raw_md = fetch_markdown(SOURCES[lang])
        parsed[lang] = parse_document(raw_md, lang=lang)

    # Validate structural parity across UK / EN / FR
    section_counts = {lang: len(parsed[lang]["sections"]) for lang in LANGUAGES}
    article_counts = {lang: len(parsed[lang]["articles"]) for lang in LANGUAGES}
    if len(set(section_counts.values())) != 1:
        raise RuntimeError(f"Section count mismatch across languages: {section_counts}")
    if len(set(article_counts.values())) != 1:
        raise RuntimeError(f"Article count mismatch across languages: {article_counts}")

    ref_ids = [a["id"] for a in parsed["en"]["articles"]]
    for lang in LANGUAGES:
        ids = [a["id"] for a in parsed[lang]["articles"]]
        if ids != ref_ids:
            raise RuntimeError(f"Article ID sequence mismatch for {lang}")

    sections_out: list[dict[str, Any]] = []
    for idx in range(len(parsed["en"]["sections"])):
        sec_en = parsed["en"]["sections"][idx]
        sections_out.append(
            {
                "id": f"section-{idx + 1}",
                "order": idx + 1,
                "titles": {lang: parsed[lang]["sections"][idx]["title"] for lang in LANGUAGES},
                "articleIds": list(sec_en["articleIds"]),
            }
        )

    articles_out: list[dict[str, Any]] = []
    for idx in range(len(parsed["en"]["articles"])):
        art_en = parsed["en"]["articles"][idx]
        entry: dict[str, Any] = {
            "id": art_en["id"],
            "number": art_en["number"],
            "sectionId": art_en["sectionId"],
            "order": idx + 1,
        }
        for lang in LANGUAGES:
            art = parsed[lang]["articles"][idx]
            entry[lang] = {
                "heading": art["heading"],
                "title": art["title"],
                "html": art["html"],
                "text": art["text"],
            }
        articles_out.append(entry)

    timestamp = updated_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    return {
        "meta": {
            "source": REPO_URL,
            "updatedAt": timestamp,
            "languages": list(LANGUAGES),
            "titles": {lang: parsed[lang]["title"] for lang in LANGUAGES},
            "articleCount": len(articles_out),
            "sectionCount": len(sections_out),
        },
        "sections": sections_out,
        "articles": articles_out,
    }


def write_outputs(dataset: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    json_path = DATA_DIR / "rules.json"
    js_path = DATA_DIR / "rules-data.js"

    json_str = json.dumps(dataset, ensure_ascii=False, indent=2) + "\n"
    json_path.write_text(json_str, encoding="utf-8")

    js_content = (
        "// Auto-generated by scripts/fetch_rules.py — do not edit manually.\n"
        "// Source: https://github.com/roslov/petanque-rules\n"
        "(function (root) {\n"
        "  'use strict';\n"
        f"  var data = {json_str.strip()};\n"
        "  if (typeof root !== 'undefined') {\n"
        "    root.PETANQUE_RULES_DATA = data;\n"
        "  }\n"
        "  if (typeof module !== 'undefined' && module.exports) {\n"
        "    module.exports = data;\n"
        "  }\n"
        "})(typeof window !== 'undefined' ? window : globalThis);\n"
    )
    js_path.write_text(js_content, encoding="utf-8")


def main() -> int:
    dataset = build_dataset()
    write_outputs(dataset)
    print(
        f"Generated data/rules.json and data/rules-data.js: "
        f"{dataset['meta']['sectionCount']} sections, {dataset['meta']['articleCount']} articles."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
