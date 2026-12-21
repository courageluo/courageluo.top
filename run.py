import functools
import http.server
import pathlib
import socketserver

ROOT = pathlib.Path(__file__).resolve().parent

class Handler(http.server.SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code == 404:
            target = pathlib.Path(self.translate_path(self.path))
            if not target.exists():
                body = (ROOT / "404.html").read_bytes()
                self.send_response(404)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                if self.command != "HEAD":
                    self.wfile.write(body)
                return
        super().send_error(code, message, explain)

HandlerWithRoot = functools.partial(Handler, directory=str(ROOT))

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

with Server(("", 8000), HandlerWithRoot) as httpd:
    print("serving at port", 8000)
    httpd.serve_forever()
