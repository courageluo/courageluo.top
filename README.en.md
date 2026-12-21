# Courage Luo's Personal Website

**[简体中文](README.md) | [English](README.en.md)**

This is my personal website and a record of my journey into web development, starting with HTML. What began as a simple page has gradually grown to include interactive tools, a personal blog, and scripts for font and site maintenance. It remains a work in progress.

**Live site:** [courageluo.top](https://courageluo.top)

## Run Locally

The site consists primarily of static pages, but some content needs to be loaded over HTTP. To preview it locally, clone the repository and start the included server script:

```bash
git clone https://github.com/courageluo/courageluo.top.git
cd courageluo.top
python run.py
```

Once the server is running, open `run.url` or visit `http://127.0.0.1:8000/` in your browser.

You can also open `index.html` directly, although some dynamically loaded content may not work as expected.

## What's on the Site

- **[Number Guessing Game](https://courageluo.top/pages/guessnum.html)**: A simple guessing game and the site's first interactive page, preserving a glimpse of where the project started.
- **[Factorization Practice](https://courageluo.top/pages/factorize.html)**: A small app for practicing factorization, with both single-round practice and an endless score-based mode.
- **[Personal Blog](https://courageluo.top/blog/)**: A collection of my thoughts, study notes, and other writing.

## Project Structure

```text
/
├─ index.html              Home page
├─ 404.html                404 page and redirects for legacy links
├─ robots.txt              Crawler rules
├─ sitemap.xml             Sitemap
├─ assets/
│  ├─ css/                 Shared and page-specific styles, including font subset CSS
│  ├─ js/                  Site scripts
│  ├─ fonts/               Source font files and generated subsets/
│  └─ img/                 Images, backgrounds, and icons
├─ blog/
│  ├─ index.html           Blog home page
│  ├─ articles.json        Article index and metadata
│  ├─ sentences.json       Random sentences for the blog
│  ├─ templates/           Templates for new articles
│  └─ posts/               Blog posts
├─ libs/                   Third-party libraries
├─ pages/                  Standalone pages
├─ partials/               Shared HTML fragments (footer)
└─ tools/                  Local maintenance scripts
   ├─ subset_fonts.py      Update font subsets
   ├─ generate_sitemap.py  Update sitemap.xml and robots.txt
   ├─ check_links.py       Check local references
   └─ smoke_test.py        Run smoke tests
```
