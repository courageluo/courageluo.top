# tools 工具说明

此目录下的脚本均为本地维护工具，不参与网页运行；网站可以直接用 Live Server 预览。

- `subset_fonts.py`
  扫描当前 HTML、站点 JS 和博客 JSON 中的用字，将 `assets/fonts/` 中的中文字体源文件切分为 `assets/fonts/subsets/` 下的 woff2 分片，并生成 `assets/css/fonts.css`（默认字体）与 `assets/css/fonts-21.css`（江城黑体 2.1，按需加载）。修改文章内容或更换中文字体后运行一次即可。
  依赖：`pip install fonttools brotli`。

- `new_post.py`
  根据 `blog/templates/article.html` 创建新文章目录（自动取下一个四位编号），创建 `assets/` 目录并追加 `blog/articles.json` 条目。
  示例：`python tools/new_post.py --title "文章标题" --slug my-topic --category "分类" --tags "标签1,标签2"`

- `generate_sitemap.py`
  根据 `blog/articles.json` 和固定页面生成根目录的 `sitemap.xml` 与 `robots.txt`。新增文章或修改文章更新时间后运行一次即可。

- `check_links.py`
  静态检查全站 HTML、CSS、JS、JSON 中的本地引用是否存在，并检查是否残留旧目录路径。

- `smoke_test.py`
  启动本地临时 HTTP 服务，请求主要页面和关键资源，确认均返回 200。
