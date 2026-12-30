#!/usr/bin/env python3
"""Startar sidan på http://localhost:8123 (avsluta med Ctrl+C)."""
import functools, http.server
from pathlib import Path


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # standard är 5, då tappas filer när webbläsaren hämtar många samtidigt


SITE = Path(__file__).resolve().parent / "public"


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):  # samma säkerhetsinställningar som Cloudflare, så att fel syns lokalt
        for line in (SITE / "_headers").read_text("utf-8").splitlines()[1:]:
            self.send_header(*line.strip().split(": ", 1))
        super().end_headers()


handler = functools.partial(Handler, directory=str(SITE))
if __name__ == "__main__":
    print("Öppna http://localhost:8123", flush=True)
    try:
        Server(("127.0.0.1", 8123), handler).serve_forever()
    except KeyboardInterrupt:
        pass
