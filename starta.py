#!/usr/bin/env python3
"""Startar sidan på http://localhost:8123 (avsluta med Ctrl+C)."""
import functools, http.server
from pathlib import Path


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # standard är 5, då tappas filer när webbläsaren hämtar många samtidigt


handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent / "public"))
if __name__ == "__main__":
    print("Öppna http://localhost:8123", flush=True)
    try:
        Server(("127.0.0.1", 8123), handler).serve_forever()
    except KeyboardInterrupt:
        pass
