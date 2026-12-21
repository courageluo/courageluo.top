"""Create a new blog post directory from the template and update articles.json.

Usage:
    python tools/new_post.py --title "文章标题" --slug my-topic --category "分类"
    python tools/new_post.py --title "标题" --slug my-topic --description "摘要" --date "2026.12.20 12:00"
"""

import argparse
import datetime
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "blog" / "posts"
TEMPLATE_PATH = ROOT / "blog" / "templates" / "article.html"
ARTICLES_PATH = ROOT / "blog" / "articles.json"
DOMAIN = "https://courageluo.top"

def next_number():
    numbers = []
    for child in POSTS_DIR.iterdir():
        if child.is_dir():
            m = re.match(r"^(\d{4})\.", child.name)
            if m:
                numbers.append(int(m.group(1)))
    number = (max(numbers) + 1) if numbers else 1
    if number > 9999:
        raise ValueError("文章编号已超过 9999")
    return number

def main():
    parser = argparse.ArgumentParser(description="创建新博客文章并更新 articles.json")
    parser.add_argument("--title", required=True, help="文章标题")
    parser.add_argument("--slug", required=True, help="目录短名，小写英文/数字/连字符，如 my-topic")
    parser.add_argument("--category", default="未分类", help="文章分类")
    parser.add_argument("--description", default="文章摘要", help="文章摘要（用于 meta/OG）")
    parser.add_argument("--tags", default="", help="文章标签，逗号分隔，如 C++,算法")
    parser.add_argument("--date", default=None, help="修改时间，格式 YYYY.MM.DD HH:MM，默认当前时间")
    parser.add_argument("--dry-run", action="store_true", help="只输出将要创建的内容，不写文件")
    args = parser.parse_args()

    title = args.title.strip()
    slug = args.slug.strip().lower()
    category = args.category.strip() or "未分类"
    description = args.description.strip() or "文章摘要"

    if not title:
        print("错误：标题不能为空", file=sys.stderr)
        return 1
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        print("错误：slug 只能包含小写字母、数字和连字符，例如 my-topic", file=sys.stderr)
        return 1

    modified = args.date.strip() if args.date else datetime.datetime.now().strftime("%Y.%m.%d %H:%M")
    if not re.fullmatch(r"\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}", modified):
        print("错误：date 格式应为 YYYY.MM.DD HH:MM", file=sys.stderr)
        return 1

    number = next_number()
    dir_name = f"{number:04d}.{slug}"
    post_dir = POSTS_DIR / dir_name
    index_path = post_dir / "index.html"
    url = f"posts/{dir_name}/"

    if post_dir.exists():
        print(f"错误：目录已存在：{post_dir.relative_to(ROOT)}", file=sys.stderr)
        return 1

    articles = json.loads(ARTICLES_PATH.read_text(encoding="utf-8"))
    if any(article.get("url") == url for article in articles):
        print("错误：articles.json 中已存在相同 url", file=sys.stderr)
        return 1

    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    page = (
        template
        .replace("文章标题", html.escape(title, quote=True))
        .replace("文章摘要", html.escape(description, quote=True))
        .replace("0000.example", dir_name)
    )
    tags = [tag.strip() for tag in args.tags.split(",") if tag.strip()]
    new_article = {
        "url": url,
        "title": title,
        "modified": modified,
        "category": category,
        "tags": tags,
    }
    articles.append(new_article)

    if args.dry_run:
        print(f"[dry-run] 将创建 {index_path.relative_to(ROOT)}")
        print(f"[dry-run] 将添加 articles.json 条目：{json.dumps(new_article, ensure_ascii=False)}")
        return 0

    post_dir.mkdir(parents=True, exist_ok=False)
    (post_dir / "assets").mkdir()
    index_path.write_text(page, encoding="utf-8", newline="")
    ARTICLES_PATH.write_text(
        json.dumps(articles, ensure_ascii=False, indent=4) + "\n",
        encoding="utf-8",
        newline="",
    )

    print(f"已创建文章：{index_path.relative_to(ROOT)}")
    print(f"已更新：{ARTICLES_PATH.relative_to(ROOT)}")
    print("后续建议：")
    print("  1. 编辑新文章正文与 assets/ 资源")
    print("  2. 运行 python tools/generate_sitemap.py 更新 sitemap.xml")
    print("  3. 如新增了较多汉字，运行 python tools/subset_fonts.py 更新字体分片")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
