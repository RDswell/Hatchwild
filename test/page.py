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
    # Two grown neighbours go on a date, by tapping, in real time
    page.click('#card .go')
    page.evaluate('''() => { const { s, G } = hatchwild, a = s.nests[0]; a.stage = 2; a.name = 'Ember'; s.size = 9;
      const b = { ...a, id: 77, kind: 'frost', name: 'Rime', x: 8, y: 8, p: 0, temper: 'shy' }; s.nests.push(b); const p = G.plan(s, 'frost', b); G.settle(s, b, p.x, p.y); }''')
    page.wait_for_timeout(700)
    page.keyboard.press('Escape')
    page.wait_for_timeout(900)
    x, y = page.evaluate('() => { const h = hatchwild, [a, b] = h.view.at(h.s, h.life, h.s.nests[0]); return h.view.toScreen(a, b - 20); }')
    page.mouse.click(x, y)
    page.locator('#sheet button', has_text='Date').click()
    page.locator('.dates button', has_text='Rime').click()
    page.wait_for_function('hatchwild.s.dates === 1', timeout=25000)
    assert page.evaluate('hatchwild.s.bonds[0].love') > 3 and not errors, errors
    # A friendly match with a visitor on the team, while an egg hatches at home
    page.evaluate('''() => { const { s, G } = hatchwild; s.eggs.dragon = 1; const p = G.plan(s, 'water'), n = G.place(s, p.x, p.y); G.prepare(s, p.x, p.y, 'lake'); n.p = n.need - 3; }''')
    page.wait_for_timeout(400)
    page.click('#match')
    page.locator('#card button', has_text='Start').click()
    page.locator('.acts3 button', has_text='Breath').click()
    page.locator('.last > button').click()
    page.wait_for_function("hatchwild.fight.phase === 'orders' && hatchwild.fight.m.turn === 2", timeout=30000)
    assert page.evaluate('hatchwild.s.found.water') and not page.is_visible('#veil'), 'news from home must wait for the match to end'
    leave = page.locator('.atop button')
    leave.click()
    leave.click()
    page.wait_for_selector('#card h1')
    assert 'Meanwhile' in page.inner_text('#card') and not page.evaluate('!!hatchwild.fight') and not errors, errors
    browser.close()
print(f'ok  the page keeps time, and a {kind} hatches content in two taps, grown neighbours go on a date, and matches run')
