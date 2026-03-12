#!/usr/bin/env python3
"""
BNB AI Summarizer - KDE Connect Push Server
Runs a local server that forwards answers from the Chrome extension to your phone.

Setup:
1. Install KDE Connect on your PC and Android phone
2. Pair them on the same WiFi
3. Run: kdeconnect-cli -l  to get your device ID
4. Replace DEVICE_ID below with your phone's ID
5. Run: python3 kde-push-server.py
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import subprocess
import urllib.parse

# Replace this with your phone's device ID
# Get it by running: kdeconnect-cli -l
DEVICE_ID = "YOUR_DEVICE_ID_HERE"

PORT = 7716

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length).decode('utf-8')
        params = urllib.parse.parse_qs(body)
        text = params.get('text', [''])[0]

        if text and DEVICE_ID != "YOUR_DEVICE_ID_HERE":
            subprocess.run([
                'kdeconnect-cli', '-d', DEVICE_ID,
                '--share-text', text[:300]
            ])

        self.send_response(200)
        self.add_header('Access-Control-Allow-Origin', '*')
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.add_header('Access-Control-Allow-Origin', '*')
        self.add_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.end_headers()

    def log_message(self, *args):
        pass  # silent

if __name__ == "__main__":
    if DEVICE_ID == "YOUR_DEVICE_ID_HERE":
        print("ERROR: Please update DEVICE_ID in this file.")
        print("Run: kdeconnect-cli -l  to find your device ID.")
        exit(1)

    print(f"BNB Push Server running on port {PORT}")
    print(f"Device: {DEVICE_ID}")
    print("Press Ctrl+C to stop.")
    HTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
