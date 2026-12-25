"""Renders every land tile, egg, nest, cloud and the island's rock with bake.c, and packs them into art/.

Run from the project folder: python3 tools/bake.py        Needs gcc and Pillow. Players need none of this.
"""
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

LANDS = 12
tmp = tempfile.mkdtemp()
exe = os.path.join(tmp, 'bake')
subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-w', 'tools/bake.c', '-o', exe, '-lm'])


def render(job):
    thing, var, flat = job
    raw = os.path.join(tmp, f'{thing}_{var}_{flat}.raw')
    w, h = map(int, subprocess.check_output([exe, str(thing), str(var), str(flat), raw]).split())
    return job, Image.frombytes('RGBA', (w, h), open(raw, 'rb').read())


only = sys.argv[1:]
jobs = [(l, v, 0) for l in range(LANDS) for v in range(4)] + [(l, 0, 1) for l in range(LANDS)]
extra = [(t, 0, 0) for t in range(12, 17)] + [(17, v, 0) for v in range(3)] + [(18, 0, 0)]
with ThreadPoolExecutor(os.cpu_count()) as pool:
    if not only or 'land' in only:
        w, h = 216, 312
        sheet = Image.new('RGBA', (w * 10, h * 6))
        for (l, v, f), im in pool.map(render, jobs):  # each land: four variants, then the cleared one for nests
            i = l * 5 + (4 if f else v)
            sheet.paste(im, (i % 10 * w, i // 10 * h))
        sheet.save('art/land.webp', quality=90, method=6)
    if not only or 'rest' in only:
        pics = dict(pool.map(render, extra))
        eggs = Image.new('RGBA', (392 * 2 + 288 * 3, 352))
        eggs.paste(pics[(12, 0, 0)], (0, 0)); eggs.paste(pics[(13, 0, 0)], (392, 0))
        for i in range(3):
            eggs.paste(pics[(14 + i, 0, 0)], (784 + 288 * i, 0))
        eggs.save('art/eggs.webp', quality=92, method=6)
        sky = Image.new('RGBA', (640, 960))
        for i in range(3):
            sky.paste(pics[(17, i, 0)], (0, 320 * i))
        sky.save('art/clouds.webp', quality=80, method=6)
        pics[(18, 0, 0)].save('art/rock.webp', quality=86, method=6)
