"""Opens the real page and checks that time passes and an egg hatches by itself, which the Node tests cannot see.

Run from the project folder: python3 test/page.py        Needs Playwright for Python with Chromium.
"""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright

shots = os.environ.get('SHOTS')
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
    # A grown creature gets an amulet, its trust earns the next level, and another jewel can take its place
    page.click('#card button.go')
    page.evaluate("(() => { const { s, G, pick } = hatchwild, n = s.nests.find(n => n.stage === 2); s.wonder = 1000; n.trust = 3; pick(n); })()")
    page.wait_for_selector('#sheet .flip'); page.click('#sheet .flip'); page.wait_for_selector('.gemrow')
    if shots: page.screenshot(path=shots + '/gem-sheet.png')
    page.click('.gemrow')
    if shots: page.screenshot(path=shots + '/gem-choose.png')
    page.locator('.gems > div', has_text='Rose quartz').locator('button').click()
    assert page.evaluate("JSON.stringify(hatchwild.s.nests.find(n => n.gem).gem)") == '{"kind":"rose","level":1}'
    assert 'Needs 3 hearts' in page.inner_text('.gems .on')
    page.evaluate("hatchwild.s.nests.find(n => n.gem).trust = 15")
    page.click('#card > button')
    page.wait_for_function("document.querySelector('.gemrow').innerText.includes('upgrade')")
    page.click('.gemrow')
    page.locator('.gems .on button').click()
    page.locator('.gems > div', has_text='Sunstone').locator('button').click()
    assert page.evaluate("JSON.stringify(hatchwild.s.nests.find(n => n.gem).gem)") == '{"kind":"sun","level":2}'
    if shots: page.screenshot(path=shots + '/gem-worn.png')
    assert page.evaluate('document.documentElement.scrollWidth') <= page.evaluate('innerWidth')
    page.click('#card > button')
    # The Book: goals reached are marked, a keepsake can be put away, and a creature's page leads to its family
    page.wait_for_timeout(4200)
    while page.is_visible('#veil'): page.locator('#card > button.go').click()
    assert page.evaluate("hatchwild.s.goals.hatch && hatchwild.s.goals.grown && hatchwild.s.goals.bronze")
    page.click('#book')
    if shots: page.screenshot(path=shots + '/book-goals.png')
    assert page.locator('.chapter').count() == 7 and page.locator('.goal.now').count() == 1
    page.locator('.tabs button', has_text='Creatures').click()
    if shots: page.screenshot(path=shots + '/book-kinds.png')
    page.locator('.card', has_text='Fire dragon').click()
    if shots: page.screenshot(path=shots + '/book-kind.png')
    page.locator('.crew button').first.click()
    assert 'family' in page.inner_text('#card h1')
    page.locator('#card > button.go').click()
    page.locator('#card > button.go').click()
    page.locator('.card', has_text='Not found yet').first.click()
    assert 'Another clue' in page.inner_text('#card')
    page.locator('#card > button.go').click()
    page.locator('.tabs button', has_text='Lands').click()
    assert page.locator('.lands canvas').count() == 12
    assert page.evaluate('document.documentElement.scrollWidth') <= page.evaluate('innerWidth')
    page.locator('#card > button.go').click()
    # The Pet button: every press is felt, trust grows once a minute, and the panel shows it
    page.evaluate("(() => { const n = hatchwild.s.nests.find(n => n.kind); n.trust = 0; n.petT = 0; hatchwild.pick(null); hatchwild.pick(n); })()")
    page.wait_for_timeout(400); slim = page.locator('#sheet').bounding_box()['height']; assert slim < 150, page.inner_text("#sheet"); assert not page.is_visible('#egg'); page.click('#sheet .flip'); assert page.locator('#sheet').bounding_box()['height'] > slim; assert 'Pet it to win its trust' in page.inner_text('#sheet')
    was = page.evaluate('hatchwild.s.petted'); pet = page.get_by_role('button', name='Pet', exact=True)
    for _ in range(5): pet.click(); page.wait_for_timeout(120)
    assert page.evaluate('hatchwild.s.petted') == was + 5 and page.evaluate('hatchwild.s.nests.find(n => n.kind).trust') == 1
    assert 'Loved it!' in page.inner_text('#sheet') and page.locator('.love .part').count() == 1
    page.click('#sheet .x'); page.click('#shape'); assert page.is_visible('#tools') and not page.is_visible('#egg'); page.click('#done'); assert page.is_visible('#egg') and not page.is_visible('#tools')
    # An Ancient: called, helped with one tap, hatched, and there for good
    page.evaluate('''() => { const { s, G } = hatchwild; s.size = 12; s.wonder = 3000; let id = 900; for (const kind of ['fire', 'frost', 'griffin', 'pegasus', 'phoenix', 'unicorn', 'forest', 'water', 'thunderbird', 'kitsune']) { s.found[kind] = 1; if (s.nests.some(n => n.kind === kind)) continue; const n = { id: id++, kind, name: kind, stage: 2, p: 0, x: -9, y: 0, temper: 'bold', trust: 0, petT: 0 }; s.nests.push(n); const p = G.plan(s, kind, n); if (!p) { s.nests.pop(); continue; } G.settle(s, n, p.x, p.y); } for (const kind of ['caladrius', 'baku']) s.found[kind] = 1; for (const n of s.nests) if (n.kind) n.stage = 2; }''')
    page.wait_for_timeout(5500)
    while page.is_visible('#veil'): page.locator('#card > button.go').first.click(); page.wait_for_timeout(150)
    page.evaluate("hatchwild.s.eggs.dragon = 0; hatchwild.s.heir = []")
    page.wait_for_timeout(400)
    page.click('#egg')
    page.locator('.nursery button', has_text='Choose').click()
    page.locator('.elder', has_text='World Turtle').locator('button').click()
    assert page.evaluate('hatchwild.s.ancient.kind') == 'turtle' and page.locator('.asks p').count() == 3
    page.click('#card > button:last-child')
    page.evaluate("(() => { const { s, G } = hatchwild; for (const n of s.nests) if (n.kind) G.mend(s, n); G.ready(s, 'turtle'); s.nests = s.nests.filter(n => !n.kind || G.home(s, n).ok); G.ready(s, 'turtle'); s.ancient.p = 599; s.ancient.wait = 0; })()")
    assert page.evaluate("hatchwild.G.suits(hatchwild.s, 'turtle')"), page.evaluate("JSON.stringify(hatchwild.G.asks(hatchwild.s, 'turtle'))")
    page.wait_for_function('hatchwild.s.elders.turtle', timeout=9000)
    page.wait_for_function("document.querySelector('#card').innerText.includes('The World Turtle')", timeout=12000)
    assert 'Thank you for playing' in page.inner_text('#card')
    if shots: page.screenshot(path=shots + '/end.png')
    page.locator('#card > button.go').click()
    page.wait_for_timeout(300)
    while page.is_visible('#veil'): page.locator('#card > button.go').first.click(); page.wait_for_timeout(150)
    # An island from before the furred eggs is welcomed with its first one, which hatches on land of its own
    page.evaluate('''() => { const s = JSON.parse(JSON.stringify(hatchwild.s)); delete s.eggs.fur; s.eggs = { dragon: 0, feather: 0, hoof: 0 }; for (const k of ['fire', 'frost', 'water', 'forest', 'phoenix', 'griffin', 'unicorn', 'kelpie']) s.found[k] = 1; window.old = JSON.stringify({ at: Date.now(), s }); }''')
    old = page.evaluate('window.old')
    fresh = browser.new_context(viewport={'width': 360, 'height': 700}).new_page()
    fresh.on('pageerror', lambda e: errors.append(str(e)))
    fresh.add_init_script("if (!localStorage['hatchwild-1']) localStorage['hatchwild-1'] = " + repr(old))
    fresh.goto(f'http://127.0.0.1:{server.server_port}/')
    fresh.wait_for_function("document.querySelector('#card').innerText.includes('Furred eggs')")
    assert 'present' in fresh.inner_text('#card')
    fresh.click('#card button.go')
    fresh.click('#egg')
    fresh.wait_for_selector('.picks button')
    assert fresh.locator('.picks button').count() == 4
    if shots: fresh.wait_for_timeout(700); fresh.screenshot(path=shots + '/fur-place.png')
    fresh.locator('.picks button').nth(1).click()
    fresh.click('#sheet .go')
    fresh.evaluate('hatchwild.s.nests.at(-1).p = 1e4')
    fresh.wait_for_function("(({ s, G }) => ['kitsune', 'fenrir', 'jackalope', 'baku'].some(k => s.found[k]) && G.home(s, s.nests.at(-1)).ok)(hatchwild)", timeout=9000)
    fresh.wait_for_timeout(700)
    if shots: fresh.screenshot(path=shots + '/fur-hatch.png')
    assert not errors, errors
    browser.close()
print(f'ok  the page keeps time, and a {kind} hatches content in two taps, grown neighbours go on a date, matches run, amulets and the Book work, an Ancient hatches, and older islands get a furred egg')
