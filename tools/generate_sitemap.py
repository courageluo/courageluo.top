"""Generate robots.txt and sitemap.xml for the site.

Usage:
    python tools/generate_sitemap.py

Run after adding an article or changing its modified time in blog/articles.json.
"""

import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOMAIN = "https://courageluo.top"

STATIC_PAGES = [
    ("", None),
    ("blog/", None),
    ("pages/about.html", None),
    ("pages/factorize.html", None),
    ("pages/guessnum.html", None),
    ("pages/infotest.html", None),
    ("pages/settings.html", None),
]


def iso_date(modified):
    m = re.match(r"\s*(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})", modified)
    if not m:
        return None
    y, mo, d, hh, mm = m.groups()
    return f"{y}-{mo}-{d}T{hh}:{mm}:00+08:00"


def main():
    articles = json.loads((ROOT / "blog" / "articles.json").read_text(encoding="utf-8"))

    entries = []
    for rel, lastmod in STATIC_PAGES:
        url = f"{DOMAIN}/" if rel == "" else f"{DOMAIN}/{rel}"
        entries.append((url, lastmod))

    # Use the latest article modified time as a hint for the blog index.
    latest = None
    article_entries = []
    for article in articles:
        url_rel = article["url"]
        if not url_rel.startswith("posts/") or not url_rel.endswith("/"):
            raise ValueError(f"Unexpected article url: {url_rel}")
        path = ROOT / "blog" / url_rel / "index.html"
        if not path.exists():
            raise FileNotFoundError(path)
        url = f"{DOMAIN}/blog/{url_rel}"
        lastmod = iso_date(article.get("modified", ""))
        article_entries.append((url, lastmod))
        if lastmod and (latest is None or lastmod > latest):
            latest = lastmod

    entries = [(url, latest if rel == "blog/" else lastmod) for (rel, lastmod), (url, _) in zip(STATIC_PAGES, entries)]
    entries.extend(article_entries)

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url, lastmod in entries:
        lines.append("  <url>")
        lines.append(f"    <loc>{html.escape(url)}</loc>")
        if lastmod:
            lines.append(f"    <lastmod>{html.escape(lastmod)}</lastmod>")
        lines.append("  </url>")
    lines.append("</urlset>")

    sitemap = "\n".join(lines) + "\n"
    robots = f"User-agent: *\nAllow: /\n\nSitemap: {DOMAIN}/sitemap.xml\n"

    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8", newline="\n")
    (ROOT / "robots.txt").write_text(robots, encoding="utf-8", newline="\n")
    print(f"Generated sitemap.xml ({len(entries)} URLs) and robots.txt.")


if __name__ == "__main__":
    main()
