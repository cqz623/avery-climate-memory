#!/usr/bin/env python3
"""Optional local static validation server; never required by the website."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--port', type=int, default=8788)
args = parser.parse_args()
directory = Path(__file__).resolve().parents[3]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(directory), **kwargs)

    def end_headers(self):
        # Explicit static cache lifetime makes actual HTTP-cache testing
        # reproducible instead of assuming a browser heuristic.
        self.send_header('Cache-Control', 'public, max-age=600')
        super().end_headers()

    def log_message(self, *args):
        pass


ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()
