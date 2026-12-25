"""Two real browsers play a friendly match against each other, lose the connection once, finish, and play again.

Run from the project folder: python3 test/friend.py
Needs Playwright for Python with Chromium, and npx to run PeerJS's own introduction service on this computer.
"""
import functools, http.server, os, subprocess, sys, threading, time, urllib.request
from playwright.sync_api import sync_playwright

quiet = type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
PORT, shots = 9137, os.environ.get('SHOTS')
broker = subprocess.Popen((os.environ.get('PEERJS') or 'npx -y -p peer peerjs').split() + ['--port', str(PORT), '--path', '/', '--host', '127.0.0.1'], stdout=subprocess.DEVNULL)
try:
    for _ in range(120):
        try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{PORT}/'); break
        except OSError: time.sleep(.5)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns', '--no-proxy-server'])
        errors = []

        def phone(w, h):
            page = browser.new_context(viewport={'width': w, 'height': h}).new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script(f"window.hatchwildBroker = {{ host: '127.0.0.1', port: {PORT}, path: '/', config: {{ iceServers: [] }} }}; Object.defineProperty(navigator, 'share', {{ value: undefined }});")
            return page

        def shot(page, name):
            if shots: page.screenshot(path=f'{shots}/{name}.png')
        url = f'http://127.0.0.1:{server.server_port}/'
        a, b = phone(390, 760), phone(360, 700)
        a.goto(url)
        a.click('#card button.go')
        a.evaluate('''() => { const { s, G } = hatchwild; s.size = 9; for (const [i, [kind, name]] of [['fire', 'Ember'], ['frost', 'Rime']].entries()) {
          const n = { ...s.nests[0], id: 50 + i, kind, name, stage: 2, p: 0, x: 0, y: 0, temper: 'bold', egg: undefined, trust: 0 }; const p = G.plan(s, kind); n.x = p.x; n.y = p.y; s.nests.push(n); } }''')
        a.wait_for_timeout(700)
        a.click('#match')
        shot(a, '1-computer')
        a.locator('.seg button', has_text='A friend').click()
        shot(a, '2-friend')
        a.locator('#card button', has_text='Invite a friend').click()
        a.wait_for_selector('.code', timeout=20000)
        code = a.inner_text('.code')
        shot(a, '3-invite')
        # The friend has never played before: visitors make up the whole team
        b.goto(url + '#play=' + code)
        b.wait_for_selector('#card h1')
        shot(b, '4-join')
        b.locator('#card button', has_text='Join').click()
        for q in (a, b): q.wait_for_function('hatchwild.fight?.friend', timeout=20000)

        def go(page, act):
            for i in range(3):
                who = page.locator('.trio button').nth(i)
                if who.is_enabled():
                    who.click()
                    page.locator('.acts3 button', has_text=act).click()
            page.locator('.last > button').click()

        def match(first):
            turn = 1
            while True:
                x, y = (a, b) if turn % 2 else (b, a)
                go(x, ['Breath', 'Pounce', 'Guard'][turn % 3])
                y.wait_for_selector('.news')
                assert x.evaluate('hatchwild.fight.phase') == 'wait' and y.evaluate('hatchwild.fight.phase') == 'orders'
                if first and turn == 1: shot(x, '5-waiting'); shot(y, '6-ready')
                if first and turn == 2: # the connection drops while one of them is waiting
                    x.evaluate('hatchwild.friend.link.conn.close()')
                    for q in (a, b): q.wait_for_function("hatchwild.fight.news", timeout=20000)
                    shot(x, '7-lost')
                    for q in (a, b): q.wait_for_function("!hatchwild.fight.news", timeout=30000)
                go(y, ['Pounce', 'Breath', 'Pounce'][turn % 3])
                for q in (a, b): q.wait_for_function(f"!hatchwild.fight || hatchwild.fight.phase === 'orders' && hatchwild.fight.m.turn === {turn + 1}", timeout=40000)
                for q in (a, b): q.wait_for_timeout(150)
                if a.evaluate('!hatchwild.fight'): break
                turn += 1
            for q in (a, b): q.wait_for_selector('#card h1', timeout=20000)
            words = [q.inner_text('#card h1') for q in (a, b)]
            assert sorted(words) in (['You won!', 'Your friend won'], ['A draw!', 'A draw!']), words
            return turn
        turns = match(True)
        assert a.evaluate('hatchwild.s.matches') == 1 and b.evaluate('hatchwild.s.matches') == 1
        shot(a, '8-result')
        a.locator('#card button', has_text='Play again').click()
        b.wait_for_function("document.querySelector('#card').innerText.includes('wants to play again')")
        shot(b, '9-again')
        b.locator('#card button', has_text='Play again').click()
        for q in (a, b): q.wait_for_function('hatchwild.fight?.friend', timeout=20000)
        assert a.evaluate('hatchwild.fight.m.turn') == 1
        go(b, 'Guard')
        go(a, 'Breath')
        for q in (a, b): q.wait_for_function("hatchwild.fight.phase === 'orders' && hatchwild.fight.m.turn === 2", timeout=40000)
        leave = b.locator('.atop button')
        leave.click()
        leave.click()
        a.wait_for_function("document.querySelector('#card').innerText.includes('has left')", timeout=20000)
        assert not a.evaluate('hatchwild.fight') and not b.evaluate('hatchwild.fight') and a.evaluate('hatchwild.s.matches') == 1
        # A wrong code says so
        a.click('#card button.go')
        a.click('#match')
        a.locator('#card button', has_text='I have a code').click()
        a.fill('#code', 'bbbbb')
        a.locator('#card button', has_text='Join').click()
        a.wait_for_function("document.querySelector('#card').innerText.includes('No friend is waiting')", timeout=20000)
        # An island moves in a link, and replaces another only after a yes
        a.click('#card button:last-child')
        a.click('#menu')
        a.locator('#card button', has_text='elsewhere').click()
        link = a.input_value('#card textarea')
        shot(a, '10-carry')
        b.goto('about:blank')
        b.goto(link)
        b.wait_for_selector('#card h1')
        shot(b, '11-arrives')
        assert b.evaluate('hatchwild.s.nests.length') == 0
        b.locator('#card button', has_text='Bring it here').click()
        assert b.evaluate("hatchwild.s.nests.map(n => n.name).join()") == 'Ember,Rime' and '#' not in b.url
        b.reload()
        b.wait_for_function('window.hatchwild')
        assert b.evaluate('hatchwild.s.nests.length') == 2
        b.goto(link[:-40])
        b.wait_for_function("document.querySelector('#card').innerText.includes('damaged')")
        assert b.evaluate('hatchwild.s.nests.length') == 2 and not errors, errors
        browser.close()
finally:
    broker.terminate()
print(f'ok  two browsers played a {turns}-turn match through a lost connection and agreed, played again, and an island of {len(link)} letters moved in a link')
