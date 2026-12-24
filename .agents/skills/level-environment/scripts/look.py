#!/usr/bin/env python3
"""Look at level shots (PNG or WebP). Needs Pillow only.

  look.py sheet  <out.png> <shot>...              contact sheet with names
  look.py squint <shot> <out.png>                 the 72x40 squint test, blown up
  look.py crop   <shot> <out.png> x0,y0,x1,y1 [n] a region, n times larger (default 3)
  look.py stats  <shot> [name=x0,y0,x1,y1]...     mean luminance, saturation and colour
  look.py diff   <a> <b>                          mean difference per channel
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageStat


def load(path):
    return Image.open(path).convert('RGB')


def box(text):
    x0, y0, x1, y1 = (int(v) for v in text.split(','))
    return x0, y0, x1, y1


def row(name, im):
    r, g, b = ImageStat.Stat(im).mean
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    sat = ImageStat.Stat(im.convert('HSV')).mean[1] / 255
    print(f'{name:<18} L {lum:5.1f}  S {sat:4.2f}  rgb({r:.0f},{g:.0f},{b:.0f})')


def sheet(out, *shots):
    w, h, pad = 720, 405, 18
    cols = 2 if len(shots) <= 8 else 3
    im = Image.new('RGB', (w * cols, (h + pad) * math.ceil(len(shots) / cols)))
    draw = ImageDraw.Draw(im)
    for i, path in enumerate(shots):
        x, y = i % cols * w, i // cols * (h + pad)
        draw.text((x + 6, y + 3), os.path.splitext(os.path.basename(path))[0], fill='white')
        im.paste(load(path).resize((w, h)), (x, y + pad))
    im.save(out)


def squint(shot, out):
    small = load(shot).resize((72, 40), Image.Resampling.BOX)
    small.resize((1008, 560), Image.Resampling.NEAREST).save(out)


def crop(shot, out, region, times='3'):
    im = load(shot).crop(box(region))
    n = float(times)
    im.resize((round(im.width * n), round(im.height * n)), Image.Resampling.LANCZOS).save(out)


def stats(shot, *regions):
    im = load(shot)
    row('frame', im)
    for r in regions:
        name, _, region = r.rpartition('=')
        row(name or region, im.crop(box(region)))


def diff(a, b):
    d = ImageStat.Stat(ImageChops.difference(load(a), load(b))).mean
    print(f'{sum(d) / 3:.2f}')


COMMANDS = {'sheet': sheet, 'squint': squint, 'crop': crop, 'stats': stats, 'diff': diff}

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in COMMANDS:
        sys.exit(__doc__)
    try:
        COMMANDS[sys.argv[1]](*sys.argv[2:])
    except (TypeError, ValueError) as e:
        sys.exit(f'{e}\n{__doc__}')
