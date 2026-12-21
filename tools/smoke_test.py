"""Serve the site locally and request every page plus key assets."""

import functools
import http.server
import pathlib
import threading
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{port}"

    urls = ["/", "/404.html", "/robots.txt", "/sitemap.xml", "/blog/", "/pages/about.html", "/pages/factorize.html", "/pages/guessnum.html", "/pages/infotest.html", "/pages/settings.html"]
    for p in sorted((ROOT / "blog" / "posts").glob("*/index.html")):
        urls.append(f"/blog/posts/{p.parent.name}/")
    urls += [
        "/assets/css/base.css",
        "/assets/css/fonts.css",
        "/assets/css/fonts-21.css",
        "/assets/css/layout.css",
        "/assets/fonts/subsets/jiangchenghei-10-01.woff2",
        "/assets/fonts/subsets/smileysans-01.woff2",
        "/assets/js/site.js",
        "/assets/js/article.js",
        "/assets/js/home.js",
        "/assets/js/blog-index.js",
        "/assets/js/settings.js",
        "/assets/js/guessnum.js",
        "/assets/js/factorize.js",
        "/assets/js/infotest.js",
        "/assets/css/footer.css",
        "/assets/css/article.css",
        "/partials/footer.html",
        "/blog/articles.json",
        "/libs/prismjs/prism.full.js",
        "/libs/pdfjs/web/viewer.html",
    ]

    errors = []
    for u in urls:
        try:
            with urllib.request.urlopen(base + u, timeout=10) as resp:
                if resp.status != 200:
                    errors.append((u, resp.status))
        except Exception as exc:  # noqa: BLE001
            errors.append((u, str(exc)))

    server.shutdown()
    if errors:
        print("Smoke test failed:")
        for u, e in errors:
            print(f"  {u}: {e}")
        raise SystemExit(1)
    print(f"Smoke test OK: {len(urls)} URLs returned 200.")

if __name__ == "__main__":
    main()
