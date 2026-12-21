# Courage Luo 的个人网站

**[简体中文](README.md) | [English](README.en.md)**

这是我的个人网站，也是我从 HTML 起步学习 Web 开发的实践记录。网站从简单页面开始，逐步加入互动小工具、个人博客以及字体与站点维护脚本，目前仍在持续完善中。

**在线访问：** [courageluo.top](https://courageluo.top)

## 本地运行

网站以静态页面为主，但部分内容需要通过 HTTP 服务加载。建议克隆仓库后，使用项目提供的脚本启动本地服务：

```bash
git clone https://github.com/courageluo/courageluo.top.git
cd courageluo.top
python run.py
```

启动后，打开 `run.url`，或在浏览器中访问 `http://127.0.0.1:8000/`。

也可以直接打开 `index.html` 浏览页面，但部分依赖动态加载的内容可能无法正常显示。

## 网站内容

- **[猜数游戏](https://courageluo.top/pages/guessnum.html)**：一个简单的数字猜测小游戏，也是网站最早的互动页面，保留了项目起步时的样子。
- **[因式分解练习](https://courageluo.top/pages/factorize.html)**：用于练习因式分解的小程序，支持单局练习与无尽记分两种模式。
- **[个人博客](https://courageluo.top/blog/)**：记录我的想法、学习笔记与其他随笔。

## 目录结构

```text
/
├─ index.html              首页
├─ 404.html                404 页面与旧链接跳转
├─ robots.txt              搜索引擎抓取规则
├─ sitemap.xml             站点地图
├─ assets/
│  ├─ css/                 公共样式、页面样式与字体分片 CSS
│  ├─ js/                  站点脚本
│  ├─ fonts/               字体源文件与 subsets/ 分片
│  └─ img/                 图片、背景与图标
├─ blog/
│  ├─ index.html           博客首页
│  ├─ articles.json        文章列表与元数据
│  ├─ sentences.json       博客随机句
│  ├─ templates/           新文章模板
│  └─ posts/               文章目录
├─ libs/                   第三方库
├─ pages/                  独立功能页面
├─ partials/               公共 HTML 片段（页脚）
└─ tools/                  本地维护脚本
   ├─ subset_fonts.py      更新字体分片
   ├─ generate_sitemap.py  更新 sitemap.xml 与 robots.txt
   ├─ check_links.py       检查本地引用
   └─ smoke_test.py        运行冒烟测试
```
