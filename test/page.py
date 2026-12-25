"""Opens the real page and checks that time passes and an egg hatches by itself, which the Node tests cannot see.

Run from the project folder: python3 test/page.py        Needs Playwright for Python with Chromium.
"""
import functools, http.server, threading
from playwright.sync_api import sync_playwright

quiet = type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 390, 'height': 760})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('#card button.go')
    page.click('#egg')
    page.click('#sheet .go')
    page.evaluate('hatchwild.s.nests[0].p = 57')
    page.wait_for_timeout(4500)
    time, kind, happy = page.evaluate('[hatchwild.s.time, hatchwild.s.nests[0].kind, hatchwild.G.home(hatchwild.s, hatchwild.s.nests[0]).ok]')
    assert not errors, errors
    assert time > 3, f'the clock is stuck at {time}'
    assert kind and happy, 'the egg did not hatch content'
    page.wait_for_selector('#card h1')
    browser.close()
print(f'ok  the page keeps time, and a {kind} hatches content in two taps')
