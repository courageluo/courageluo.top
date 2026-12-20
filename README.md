# Courage Luo 的网站

一个并不完整的网站构想，作为我从零开始学习 HTML 的记录。现在网页上有几个简单的功能，您可以通过[点击此处](https://courageluo.top)访问。

An incomplete website concept as a record of my learning HTML from scratch. There are several simple functions on the webpage now, which you can access by [clicking here](https://courageluo.top).

## 运行

克隆仓库到本地，进入目录并运行 `run.py`。

Clone the repo to your computer, then go into the root directory and run `run.py`.

```bash
git clone https://github.com/courageluo/courageluo.top.git
cd courageluo.top
python run.py
```

然后打开 `run.url` 或访问 `http://127.0.0.1:8000/` 来运行这个网站。当然，您也可以通过直接打开 `index.html` 运行，但这样可能无法动态加载内容。

Then open `run.url` or access `http://127.0.0.1:8000/` to run this website. Of course, you can also run it by opening `index.html` directly, but this may not load the content dynamically.

## 猜数游戏

一个非常简单的[猜数小游戏](https://courageluo.top/pages/guessnum.html)。

A very simple game to [guess a number](https://courageluo.top/pages/guessnum.html).

## 因式分解

一个可以用于[练习因式分解](https://courageluo.top/pages/factorize.html)的小程序，支持单局练习模式与无尽记分模式。

A small program that can be used to [practice factorization](https://courageluo.top/pages/factorize.html), supporting single-round practice and endless score mode.

## 个人博客

这是我的[个人博客](https://courageluo.top/blog/)，用于记录我的一些想法或笔记等内容，现在有几篇简单的文章。

This is my [personal blog](https://courageluo.top/blog/), which is used to record some of my thoughts or notes, etc. There are several simple articles now.

## 目录结构

```text
/
├─ index.html              首页
├─ 404.html                404 页面（含旧链接跳转）
├─ robots.txt / sitemap.xml
├─ assets/
│  ├─ css/                 公共样式、字体分片 CSS、页面公共样式
│  ├─ js/                  站点脚本（site.js、article.js、各页面脚本）
│  ├─ fonts/               字体源文件与 subsets/ 分片
│  └─ img/                 图片、背景、图标
├─ blog/
│  ├─ index.html           博客首页
│  ├─ articles.json        文章列表与元数据（标题、时间、分类、链接）
│  ├─ sentences.json       博客随机句
│  ├─ templates/           新文章模板
│  └─ posts/               文章目录（保留 0001 编号）
├─ libs/                   第三方库（jQuery、KaTeX、Prism、PDF.js）
├─ pages/                  独立页面（猜数、因式分解、关于、设置等）
├─ partials/               公共 HTML 片段（页脚）
└─ tools/                  本地维护脚本（不参与网页运行）
```

## 新增博客文章

1. 在 `blog/posts/` 下新建带四位编号的目录，例如 `blog/posts/0025.my-topic/`，文章页命名为 `index.html`（可从 `blog/templates/article.html` 复制）。
2. 将文章用到的图片、PDF、数据等放在该目录的 `assets/` 中，页面使用相对路径 `./assets/...`。
3. 在 `blog/articles.json` 中添加一项：

```json
{
    "url": "posts/0025.my-topic/",
    "title": "文章标题",
    "modified": "2026.12.20 12:00",
    "category": "分类名称"
}
```

4. 若文章使用公式或代码高亮，按需引入 `/libs/katex/...` 或 `/libs/prismjs/...` 的 CSS/JS。
5. 本地用 Live Server 或 `python run.py` 预览确认。
6. 发布前按需运行维护脚本：

```bash
python tools/subset_fonts.py      # 更新字体分片（安装了 fonttools 和 brotli 时）
python tools/generate_sitemap.py  # 更新 sitemap.xml 与 robots.txt
python tools/check_links.py       # 检查本地引用
python tools/smoke_test.py        # 冒烟测试
```

注意事项：

- 文章目录保留 `0001` 这类编号前缀，方便本地定位；目录名和资源文件名使用小写英文、数字、连字符或点号。
- 修改时间只需要改 `blog/articles.json`，页面会从该文件读取。
- 尽量保持 `<head>` 中的 `description`、`canonical`、Open Graph 标签完整。
- 不要把完整中文字体同步到页面预加载中；页面只使用 `assets/fonts/subsets/` 分片。
