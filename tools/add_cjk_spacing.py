"""Insert spaces between CJK characters and Western letters/digits in body text.

Usage:
    python tools/add_cjk_spacing.py [--dry-run]

Only visible text nodes are touched. Code blocks, inline code contents, math
formulas, scripts, styles, attributes and comments are left unchanged.
"""

import argparse
import html
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
CJK_CLASS = r"\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff"
CJK_RE = re.compile(f"[{CJK_CLASS}]")
WEST = "A-Za-z0-9"
WEST_CLASS = WEST + r"+#/._:%()\[\]-"
CJK_PUNCT = "。，、；：？！…—～·《》〈〉「」『』【】（）〔〕［］｛｝"

TOKEN_RE = re.compile(
    r"<!--.*?-->"
    r"|<script\b[^>]*>.*?</script\s*>"
    r"|<style\b[^>]*>.*?</style\s*>"
    r"|<textarea\b[^>]*>.*?</textarea\s*>"
    r"|<svg\b[^>]*>.*?</svg\s*>"
    r"|<[^>]+>"
    r"|&[a-zA-Z#0-9]+;",
    re.S | re.I,
)
TAG_NAME_RE = re.compile(r"</?\s*([a-zA-Z0-9]+)")
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}
RAW_TAGS = {"script", "style", "textarea", "svg"}
MODIFY_SKIP = {"pre", "code", "kbd", "samp", "var", "math"}
INLINE_PROTECT = {"code", "kbd", "samp", "var"}
INVISIBLE_TAGS = {"script", "style", "textarea", "svg", "template"}
BLOCK_RESET = {
    "address", "article", "aside", "blockquote", "br", "button", "caption",
    "dd", "details", "dialog", "div", "dl", "dt", "fieldset", "figcaption",
    "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header",
    "hgroup", "hr", "iframe", "img", "input", "li", "main", "nav", "ol",
    "option", "p", "pre", "section", "select", "summary", "table", "tbody",
    "td", "textarea", "tfoot", "th", "thead", "tr", "ul", "video", "audio",
    "canvas", "embed", "object",
}
PROTECTED_RE = re.compile(
    r"(\$\$[\s\S]*?\$\$"
    r"|\$[^$\n]*?\$"
    r"|\\\([\s\S]*?\\\)"
    r"|\\\[[\s\S]*?\\\]"
    r"|&[a-zA-Z#0-9]+;"
    r"|(?:https?://|www\.)[^\s<>\"']+)",
    re.S,
)


def space_plain(text):
    text = re.sub(rf"([{CJK_CLASS}])([{WEST}])", r"\1 \2", text)
    text = re.sub(rf"([{WEST}][{WEST_CLASS}]*)([{CJK_CLASS}])", r"\1 \2", text)
    return text


def space_text(text):
    parts = PROTECTED_RE.split(text)
    out = []
    # re.split with a capturing group: odd indices are protected segments
    for i, part in enumerate(parts):
        if i % 2 == 0:
            out.append(space_plain(part))
        else:
            out.append(part)
    return "".join(out)


def start_type(raw):
    if not raw:
        return None
    if raw[0].isspace():
        return "SPACE"
    s = raw.lstrip()
    if not s:
        return "SPACE"
    first = s[0]
    if first in "$\\" or first in CJK_PUNCT:
        return "OTHER"
    if CJK_RE.match(first):
        return "CJK"
    if ord(first) < 128:
        chunk = re.split(f"[\\s{CJK_CLASS}]", s, maxsplit=1)[0]
        if re.search(r"[A-Za-z0-9]", chunk):
            return "WEST"
    return "OTHER"


def end_type(raw):
    if not raw:
        return None
    s = raw.rstrip()
    if not s:
        return "SPACE"
    if raw[-1].isspace():
        return "SPACE"
    last = s[-1]
    if last in "$\\" or last in CJK_PUNCT:
        return "OTHER"
    if CJK_RE.match(last):
        return "CJK"
    if ord(last) < 128:
        chunk = re.split(f"[\\s{CJK_CLASS}]", s)[-1]
        if re.search(r"[A-Za-z0-9]", chunk):
            return "WEST"
    return "OTHER"


def need_space(prev, nxt):
    return (prev == "CJK" and nxt == "WEST") or (prev == "WEST" and nxt == "CJK")


def tokenize(fragment):
    tokens = []
    pos = 0
    for m in TOKEN_RE.finditer(fragment):
        if m.start() > pos:
            tokens.append({"kind": "text", "raw": fragment[pos:m.start()]})
        tok = m.group(0)
        if tok.startswith("<!--"):
            kind = "comment"
        elif tok.startswith("&"):
            kind = "entity"
        elif tok.startswith("<"):
            tag_m = TAG_NAME_RE.match(tok)
            if not tag_m:
                kind = "comment"
            elif tok[1:2] == "/":
                kind = "end"
                name = tag_m.group(1).lower()
                tokens.append({"kind": "tag", "tag": name, "close": True, "raw": tok})
                pos = m.end()
                continue
            else:
                name = tag_m.group(1).lower()
                if name in RAW_TAGS or tok.startswith("<!") or tok.startswith("<?"):
                    kind = "raw"
                else:
                    tokens.append({
                        "kind": "tag", "tag": name, "close": False, "raw": tok,
                        "self_closing": tok.rstrip().endswith("/>") or name in VOID_TAGS,
                    })
                    pos = m.end()
                    continue
        else:
            kind = "text"
        tokens.append({"kind": kind, "raw": tok})
        pos = m.end()
    if pos < len(fragment):
        tokens.append({"kind": "text", "raw": fragment[pos:]})
    return tokens


def process_fragment(fragment):
    tokens = tokenize(fragment)
    stack = []
    for idx, tok in enumerate(tokens):
        if tok["kind"] == "tag":
            name = tok["tag"]
            if tok["close"]:
                for j in range(len(stack) - 1, -1, -1):
                    if stack[j]["name"] == name:
                        del stack[j:]
                        break
            elif not tok["self_closing"]:
                stack.append({"name": name, "index": idx})
        elif tok["kind"] == "text":
            names = {s["name"] for s in stack}
            tok["modifiable"] = not (names & MODIFY_SKIP)
            tok["visible"] = not (names & INVISIBLE_TAGS)
            protected = [s for s in stack if s["name"] in INLINE_PROTECT]
            tok["protect_open"] = protected[0]["index"] if protected else None
        elif tok["kind"] == "entity":
            names = {s["name"] for s in stack}
            tok["visible"] = not (names & INVISIBLE_TAGS)
            tok["modifiable"] = False
            tok["protect_open"] = None

    # 1. Add spaces within each modifiable text node.
    changed = 0
    for tok in tokens:
        if tok["kind"] == "text" and tok.get("modifiable") and tok.get("visible"):
            new_raw = space_text(tok["raw"])
            if new_raw != tok["raw"]:
                changed += 1
                tok["raw"] = new_raw

    # 2. Add spaces at boundaries across inline tags / entities.
    insert_before = set()
    prev = None
    pending_tags = []  # opening inline tags seen since the last visible text
    for idx, tok in enumerate(tokens):
        if tok["kind"] in ("comment", "raw"):
            continue
        if tok["kind"] == "tag":
            name = tok["tag"]
            if name in BLOCK_RESET or name in ("pre",):
                prev = None
                pending_tags = []
            elif not tok["close"] and not tok["self_closing"]:
                pending_tags.append(idx)
            continue
        if tok["kind"] == "entity":
            if not tok.get("visible"):
                continue
            raw = tok["raw"]
            decoded = html.unescape(raw)
            if need_space(prev, start_type(decoded)):
                insert_before.add(pending_tags[0] if pending_tags else idx)
            prev = end_type(decoded) or prev
            pending_tags = []
            continue
        if tok["kind"] == "text":
            if not tok.get("visible"):
                continue
            raw = tok["raw"]
            if not raw.strip():
                prev = "SPACE"
                pending_tags = []
                continue
            if need_space(prev, start_type(raw)):
                insert_before.add(pending_tags[0] if pending_tags else idx)
            prev = end_type(raw)
            pending_tags = []

    if insert_before:
        changed += len(insert_before)
        out = []
        for idx, tok in enumerate(tokens):
            if idx in insert_before:
                out.append({"kind": "text", "raw": " ", "generated": True})
            out.append(tok)
        tokens = out

    return "".join(t["raw"] for t in tokens), changed


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    files = []
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith((".git/", "libs/", "tools/")) or rel == "google1e4746fbdd6e5256.html":
            continue
        files.append(p)

    total_files = 0
    total_changes = 0
    for p in files:
        with open(p, "r", encoding="utf-8", newline="") as f:
            text = f.read()
        if "<body" not in text:
            continue
        body_start = text.index("<body")
        open_end = text.index(">", body_start) + 1
        body_end = text.rfind("</body>")
        if body_end == -1:
            continue
        body = text[open_end:body_end]
        new_body, changes = process_fragment(body)
        if changes:
            total_files += 1
            total_changes += changes
            rel = p.relative_to(ROOT).as_posix()
            print(f"{rel}: {changes}")
            if not args.dry_run:
                new_text = text[:open_end] + new_body + text[body_end:]
                with open(p, "w", encoding="utf-8", newline="") as f:
                    f.write(new_text)
    print(f"Total: {total_files} files, {total_changes} text segments changed.")
    if args.dry_run:
        print("Dry run only; no files were modified.")


if __name__ == "__main__":
    main()
