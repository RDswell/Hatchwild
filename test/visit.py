"""Two real browsers visit each other's islands: dates until both have an egg, a swap through a lost connection, and home.

Run from the project folder: python3 test/visit.py
Needs the same things as friend.py.
"""
from phones import phones

GROW = """list => { const { s, G } = hatchwild; s.size = 10; let i = 50; for (const [kind, name] of list) { const n = { id: i++, kind, name, stage: 2, p: 0, x: 20, y: 0, temper: 'gentle', trust: 3, petT: 0, genes: { coat: kind, wing: kind, mark: 'plain', size: 1 } }; s.nests.push(n); s.found[kind] = 1; const p = G.plan(s, kind, n); G.settle(s, n, p.x, p.y); } }"""
with phones() as (phone, url, errors, shot):
    a, b = phone(390, 760), phone(360, 700)
    for page, team in ((a, [['fire', 'Ember'], ['kitsune', 'Inari']]), (b, [['frost', 'Rime'], ['unicorn', 'Luna']])):
        page.goto(url)
        page.click('#card button.go')
        page.evaluate(GROW, team)
        page.wait_for_timeout(600)
    b.evaluate("hatchwild.s.eggs = { dragon: 0, feather: 2, hoof: 0, fur: 0 }")
    wonder = a.evaluate('hatchwild.s.wonder')
    a.click('#menu')
    a.locator('#card button', has_text='Visit a friend').click()
    shot(a, 'v1-card')
    a.locator('#card button', has_text='Invite a friend').click()
    a.wait_for_selector('.code', timeout=20000)
    b.evaluate("code => { location.hash = 'visit=' + code; }", a.inner_text('.code'))
    b.wait_for_function("document.querySelector('#card').innerText.includes('visit you')")
    shot(b, 'v2-join')
    b.locator('#card button.go').click()
    for q in (a, b): q.wait_for_function('hatchwild.fight?.isle', timeout=20000)
    a.wait_for_timeout(3500)
    names = "hatchwild.fight.isle.nests.map(n => n.name).join()"
    assert a.evaluate(names) == 'Rime,Luna,Ember' and b.evaluate(names) == 'Ember,Inari,Rime', (a.evaluate(names), b.evaluate(names))
    shot(a, 'v3-visit')
    shot(b, 'v3-visit-b')

    def tap(page, name):
        x, y = page.evaluate("name => { const f = hatchwild.fight, n = f.isle.nests.find(n => n.name === name), [x, y] = f.view.at(f.isle, f.life, n); return f.view.toScreen(x, y - 26); }", name)
        page.mouse.click(x, y)

    def pick(page, name):
        for _ in range(20):
            tap(page, name)
            if page.evaluate('hatchwild.fight.sel?.name') == name: return
            page.wait_for_timeout(400)
        raise AssertionError('could not tap ' + name)
    pick(a, 'Rime')
    shot(a, 'v4-chosen')
    a.locator('.abot .go').click()
    b.wait_for_function("document.querySelector('.abot').innerText.includes('would love a date')")
    shot(b, 'v5-asked')
    b.locator('.abot button', has_text='Not now').click()
    a.wait_for_function("document.querySelector('.abot').innerText.includes('Not just now')")
    assert a.evaluate('hatchwild.s.pals.length') == 0
    for i in range(6):
        for q in (a, b): q.evaluate('hatchwild.fight.waits = {}')
        x, y, name = (a, b, 'Rime') if i % 2 == 0 else (b, a, 'Ember')
        pick(x, name)
        x.locator('.abot .go').click()
        y.wait_for_function("document.querySelector('.abot').innerText.includes('would love a date')")
        y.locator('.abot .go').click()
        for q in (a, b): q.wait_for_function('hatchwild.fight.scene', timeout=9000)
        if i == 0: a.wait_for_timeout(4200); shot(a, 'v6-date')
        for q in (a, b): q.wait_for_function('!hatchwild.fight.scene && !hatchwild.fight.plays.length', timeout=40000)
        if a.evaluate('hatchwild.s.heir.length'): break
    a.wait_for_timeout(500)
    shot(a, 'v7-egg')
    for q in (a, b): assert q.evaluate('[hatchwild.s.heir.length, hatchwild.s.pals[0].level].join()') == '1,3'
    # A swap: your love egg for a feathered one, with the connection lost in the middle
    a.locator('.abot button', has_text='Swap eggs').click()
    a.locator('.eggs button[aria-label="Love egg"]').click()
    b.wait_for_function("document.querySelector('.abot').innerText.includes('offers an egg')")
    b.locator('.abot button', has_text='offers an egg').click()
    b.locator('.eggs button[aria-label="Feathered egg"]').click()
    a.wait_for_function("document.querySelector('.swap').innerText.includes('Feathered')")
    shot(a, 'v8-swap')
    a.locator('.abot .go').click()
    a.evaluate('hatchwild.friend.link.conn.close()')
    for q in (a, b): q.wait_for_function('hatchwild.fight.news', timeout=20000)
    for q in (a, b): q.wait_for_function('!hatchwild.fight.news', timeout=30000)
    b.wait_for_function("document.querySelector('.abot').innerText.includes('Your friend agrees')")
    b.locator('.abot .go').click()
    for q in (a, b): q.wait_for_function('hatchwild.fight.log.swaps.length === 1', timeout=9000)
    assert a.evaluate('[hatchwild.s.heir.length, hatchwild.s.eggs.feather].join()') == '0,1'
    assert b.evaluate('[hatchwild.s.heir.length, hatchwild.s.eggs.feather].join()') == '2,1'
    # Looking around, and someone else to bring along
    z = a.evaluate('hatchwild.fight.view.cam.x')
    a.mouse.move(200, 300); a.mouse.down(); a.mouse.move(120, 320, steps=5); a.mouse.up()
    assert a.evaluate('hatchwild.fight.view.cam.x') != z
    a.locator('.abot button', has_text='Bring another').click()
    a.locator('.abot .crew button', has_text='Inari').click()
    a.wait_for_timeout(300)
    assert a.evaluate("hatchwild.fight.guest.name") == 'Inari'
    a.locator('.atop button').click()
    b.wait_for_function("document.querySelector('#card').innerText.includes('has gone home')", timeout=20000)
    shot(b, 'v9-home')
    text = a.inner_text('#card')
    assert 'Ember and Rime are mates now' in text and 'swapped your love egg' in text, text
    for q in (a, b):
        assert not q.evaluate('!!hatchwild.fight')
        q.locator('#card button.go').click()
        q.wait_for_timeout(300)
        while q.is_visible('#veil'): q.locator('#card button').last.click()
        assert q.evaluate('hatchwild.s.wonder') >= wonder
    # The egg with a parent on the other island hatches at home
    b.click('#egg')
    b.wait_for_timeout(300)
    shot(b, 'v10-eggs')
    b.locator('#card button', has_text='Place').first.click()
    b.wait_for_timeout(500)
    b.click('#sheet .go')
    b.evaluate('hatchwild.s.nests.at(-1).p = 1e4')
    b.wait_for_function("document.querySelector('#card').innerText.includes('child of')", timeout=9000)
    text = b.inner_text('#card')
    assert 'Ember' in text and 'Rime' in text, text
    assert b.inner_text('#card h1') not in ('Ember', 'Rime'), 'a little one needs a name of its own'
    shot(b, 'v11-hatched')
    b.reload()
    b.wait_for_function('window.hatchwild')
    assert b.evaluate('hatchwild.s.pals[0].name') == 'Ember' and not errors, errors
print('ok  two browsers visited each other, dated until both had an egg, swapped eggs through a lost connection, and one hatched at home')
