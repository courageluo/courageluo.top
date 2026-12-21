"""Split CJK fonts into unicode-range chunks for the website.

Usage (run after editing article text or changing Chinese source fonts):
    pip install fonttools brotli
    python tools/subset_fonts.py

Source fonts stay in assets/fonts/ for future regeneration; pages only load files from
assets/fonts/subsets/.
"""

import collections
import html
import pathlib
import re
import shutil

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "assets" / "fonts"
OUT_DIR = FONT_DIR / "subsets"
CSS_PATHS = {
    "main": ROOT / "assets" / "css" / "fonts.css",
    "optional": ROOT / "assets" / "css" / "fonts-21.css",
}

FONTS = [
    {"source": "JiangChengHei-500W.woff2", "prefix": "jiangchenghei-10", "family": "JiangChengHei"},
    {"source": "JiangChengHei-500W-21.woff2", "prefix": "jiangchenghei-21", "family": "JiangChengHei21"},
    {"source": "SmileySans-Oblique.woff2", "prefix": "smileysans", "family": "title"},
]

FIRST_CHUNKS = [300, 500]  # next chunk takes all remaining corpus characters
REST_CHUNK_SIZE = 2000

def count_text(text, freq):
    for ch in text:
        if ch in "\r\n\t":
            continue
        freq[ord(ch)] += 1

def collect_frequency():
    freq = collections.Counter()
    # HTML (including inline scripts/styles and spaces; any character can end up rendered).
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith((".git/", "libs/", "tools/")) or rel == "google1e4746fbdd6e5256.html":
            continue
        count_text(html.unescape(p.read_text(encoding="utf-8", errors="ignore")), freq)
    # Our own scripts (UI strings and greeting text).
    for p in sorted((ROOT / "assets" / "js").glob("*.js")):
        count_text(p.read_text(encoding="utf-8", errors="ignore"), freq)
    # Data rendered dynamically by the blog / Phigros / ISRC pages.
    json_files = [
        ROOT / "blog" / "articles.json",
        ROOT / "blog" / "sentences.json",
        ROOT / "blog" / "posts" / "0020.phigros-reference" / "assets" / "songs.json",
    ]
    import json

    def walk(value):
        if isinstance(value, str):
            count_text(value, freq)
        elif isinstance(value, list):
            for v in value:
                walk(v)
        elif isinstance(value, dict):
            for v in value.values():
                walk(v)

    for p in json_files:
        if p.exists():
            walk(json.loads(p.read_text(encoding="utf-8")))
    data_dat = ROOT / "blog" / "posts" / "0019.isrc-reference" / "assets" / "data.dat"
    if data_dat.exists():
        count_text(data_dat.read_text(encoding="utf-8", errors="ignore"), freq)
    return freq

def make_ranges(codepoints):
    cps = sorted(codepoints)
    parts = []
    start = prev = None
    for cp in cps:
        if start is None:
            start = prev = cp
        elif cp == prev + 1:
            prev = cp
        else:
            parts.append((start, prev))
            start = prev = cp
    if start is not None:
        parts.append((start, prev))

    def fmt(cp):
        return f"U+{cp:04X}"

    out = []
    for a, b in parts:
        out.append(fmt(a) if a == b else f"U+{a:04X}-{b:04X}")
    return ", ".join(out)

def build_chunks(cps, freq):
    cps = set(cps)
    used = sorted((c for c in cps if c in freq), key=lambda c: (-freq[c], c))
    chunks = []
    pos = 0
    for size in FIRST_CHUNKS:
        if pos >= len(used):
            break
        chunks.append(used[pos:pos + size])
        pos += size
    if pos < len(used):
        chunks.append(used[pos:])
    remaining = sorted(cps - set(used))
    for i in range(0, len(remaining), REST_CHUNK_SIZE):
        chunks.append(remaining[i:i + REST_CHUNK_SIZE])
    return chunks

def main():
    freq = collect_frequency()
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    css_blocks = {
        "main": ["/* 由 tools/subset_fonts.py 生成，请勿手动修改 */", ""],
        "optional": ["/* 江城黑体 2.1 按需加载分片，由 tools/subset_fonts.py 生成 */", ""],
    }
    summary = []

    for conf in FONTS:
        target_css = css_blocks["optional" if conf["family"] == "JiangChengHei21" else "main"]
        src = FONT_DIR / conf["source"]
        font = TTFont(src)
        original_cmap = set(font.getBestCmap())
        chunks = build_chunks(original_cmap, freq)

        # Decoding WOFF2 glyf data is slow in Python; decompress once and subset from TTF.
        tmp_ttf = FONT_DIR / f"_{conf['prefix']}-tmp.ttf"
        font.flavor = None
        font.save(str(tmp_ttf))
        font.close()

        seen = set()
        total_size = 0
        try:
            for idx, chunk in enumerate(chunks, start=1):
                out_name = f"{conf['prefix']}-{idx:02d}.woff2"
                out_path = OUT_DIR / out_name
                options = subset.Options()
                options.flavor = "woff2"
                options.layout_features = ["*"]
                options.name_IDs = ["*"]
                options.name_legacy = True
                options.name_languages = ["*"]
                sub_font = subset.load_font(str(tmp_ttf), options)
                subsetter = subset.Subsetter(options=options)
                subsetter.populate(unicodes=chunk)
                subsetter.subset(sub_font)
                subset.save_font(sub_font, str(out_path), options)
                sub_font.close()

                check = TTFont(out_path)
                actual_cmap = set(check.getBestCmap())
                check.close()
                if not actual_cmap.issubset(original_cmap):
                    extra = actual_cmap - original_cmap
                    raise RuntimeError(f"{out_name}: unexpected extra codepoints {len(extra)}")
                if not set(chunk).issubset(actual_cmap):
                    missing = set(chunk) - actual_cmap
                    raise RuntimeError(f"{out_name}: missing {len(missing)} requested codepoints")
                # fontTools may retain extra cmap entries that share a glyph with this chunk;
                # assign each codepoint to the first chunk that contains it to avoid overlapping unicode-range.
                range_cps = actual_cmap - seen
                seen |= range_cps
                size = out_path.stat().st_size
                total_size += size

                if not range_cps:
                    continue
                target_css.append("@font-face {")
                target_css.append(f"    font-family: {conf['family']};")
                target_css.append(f"    src: url('/assets/fonts/subsets/{out_name}') format('woff2');")
                target_css.append("    font-display: swap;")
                target_css.append(f"    unicode-range: {make_ranges(range_cps)};")
                target_css.append("}")
                target_css.append("")
        finally:
            tmp_ttf.unlink(missing_ok=True)

        if seen != original_cmap:
            missing = original_cmap - seen
            raise RuntimeError(f"{conf['source']}: {len(missing)} codepoints not covered")
        summary.append((conf["prefix"], len(chunks), total_size, src.stat().st_size))

    for key, path in CSS_PATHS.items():
        path.write_text("\r\n".join(css_blocks[key]) + "\r\n", encoding="utf-8", newline="")
    print("Generated font subsets:")
    for prefix, count, size, orig in summary:
        print(f"  {prefix}: {count} chunks, {size/1024:.0f} KB (original {orig/1024:.0f} KB)")
    for key, path in CSS_PATHS.items():
        print(f"CSS [{key}]: {path.relative_to(ROOT)} ({path.stat().st_size/1024:.0f} KB)")

if __name__ == "__main__":
    main()
