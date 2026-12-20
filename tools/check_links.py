"""Static reference checker for the site (run: python tools/check_links.py)."""

import pathlib
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = pathlib.Path(__file__).resolve().parent.parent

SKIP_DIRS = {".git", "tools", "libs"}
TEXT_EXT = {".html", ".css", ".js", ".json"}


def iter_scan_files():
    for p in ROOT.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT).as_posix()
        if any(rel == d or rel.startswith(d + "/") for d in SKIP_DIRS):
            continue
        if p.suffix.lower() in TEXT_EXT:
            yield p


def strip_html_comments(text):
    return re.sub(r"<!--.*?-->", "", text, flags=re.S)


def resolve_ref(raw, base_dir, origin_file, errors):
    raw = raw.strip()
    if not raw:
        return
    if raw.startswith(("http://", "https://", "//", "#", "mailto:", "javascript:", "data:", "tel:", "blob:")):
        return
    if "${" in raw or "{{" in raw or raw.startswith("?"):
        return
    path_part = unquote(urlsplit(raw).path)
    if not path_part:
        return
    if path_part.startswith("/"):
        target = ROOT / path_part.lstrip("/")
    else:
        target = (base_dir / path_part).resolve()
        try:
            target.relative_to(ROOT)
        except ValueError:
            errors.append((origin_file, raw, "outside site root"))
            return
    if target.is_dir():
        target = target / "index.html"
    if not target.exists():
        errors.append((origin_file, raw, f"missing: {target.relative_to(ROOT).as_posix()}"))


def main():
    errors = []
    checked = 0
    files = list(iter_scan_files())
    for p in files:
        rel = p.relative_to(ROOT).as_posix()
        text = p.read_text(encoding="utf-8", errors="replace")
        if p.suffix == ".html":
            text = strip_html_comments(text)
            text = re.sub(r"<script\b[^>]*>.*?</script>", "", text, flags=re.I | re.S)
            attrs = re.findall(r'\b(?:href|src|action|poster)\s*=\s*["\']([^"\']+)["\']', text, flags=re.I)
            for raw in attrs:
                checked += 1
                resolve_ref(raw, p.parent, rel, errors)
            # inline CSS url(...)
            for raw in re.findall(r"(?<![A-Za-z])url\(\s*['\"]?([^'\")]+)", text, flags=re.I):
                checked += 1
                resolve_ref(raw, p.parent, rel, errors)
            for raw in re.findall(r"fetch\(\s*['\"]([^'\"]+)['\"]", text):
                checked += 1
                resolve_ref(raw, p.parent, rel, errors)
        elif p.suffix == ".css":
            for raw in re.findall(r"url\(\s*['\"]?([^'\")]+)", text, flags=re.I):
                checked += 1
                resolve_ref(raw, p.parent, rel, errors)
        elif p.suffix == ".json":
            if p.name == "articles.json":
                data = __import__("json").loads(text)
                for item in data:
                    checked += 1
                    resolve_ref(item["url"], p.parent, rel, errors)
        elif p.suffix == ".js":
            # Only verify root-absolute asset literals in our own scripts.
            for raw in re.findall(r"['\"](/[^'\"]+\.(?:svg|png|jpe?g|webp|gif|woff2?|ttf|css|js|json|mjs|pdf))(?:\?[^'\"]*)?['\"]", text, flags=re.I):
                checked += 1
                resolve_ref(raw, p.parent, rel, errors)

    # Stale path prefixes that must not remain (except in 404 redirect map).
    stale_patterns = ["/href/", "/page/", "/font/", "/img/", "/footer/", "/blog/content/", "/blog/quote-js/", "/blog/title/", "/blog/blog.html"]
    for p in files:
        rel = p.relative_to(ROOT).as_posix()
        if rel == "404.html":
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        for new in ("/assets/img/", "/assets/fonts/", "/assets/css/", "/assets/js/", "/pages/", "/partials/", "/libs/", "/blog/posts/"):
            text = text.replace(new, "")
        for pat in stale_patterns:
            if pat in text:
                errors.append((rel, pat, "stale path prefix"))

    if errors:
        print(f"Found {len(errors)} issue(s):")
        for rel, raw, reason in errors:
            print(f"  {rel}: {raw} -> {reason}")
        sys.exit(1)
    print(f"OK: checked {checked} local references in {len(files)} files; no broken links or stale path prefixes.")


if __name__ == "__main__":
    main()
