"""Two or more pretend phones for the tests: the game on a local address, and a local service to introduce them."""
import contextlib, http.server, os, subprocess, threading, time, urllib.request
from playwright.sync_api import sync_playwright

PORT = 9137


@contextlib.contextmanager
def phones():
    quiet = type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    broker = subprocess.Popen((os.environ.get('PEERJS') or 'npx -y -p peer peerjs').split() + ['--port', str(PORT), '--path', '/', '--host', '127.0.0.1'], stdout=subprocess.DEVNULL)
    try:
        for _ in range(120):
            try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{PORT}/'); break
            except OSError: time.sleep(.5)
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns', '--no-proxy-server'])
            errors, shots = [], os.environ.get('SHOTS')

            def phone(w, h):
                page = browser.new_context(viewport={'width': w, 'height': h}).new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.add_init_script(f"window.hatchwildBroker = {{ host: '127.0.0.1', port: {PORT}, path: '/', config: {{ iceServers: [] }} }}; Object.defineProperty(navigator, 'share', {{ value: undefined }});")
                return page

            def shot(page, name):
                if shots: page.screenshot(path=f'{shots}/{name}.png')
            yield phone, f'http://127.0.0.1:{server.server_port}/', errors, shot
            browser.close()
    finally:
        broker.terminate()
