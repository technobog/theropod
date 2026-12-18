"""Zoomed view of a hand-pixel text grid, for cleanup.

python3 view_hand.py hand/x.txt out.png [scale] [x0 y0 x1 y1] [--grid]
--grid draws a faint 1 px grid and labeled lines every 10 px.
"""
import sys
from PIL import Image, ImageDraw

CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def load(path):
    pal, rows, part = {}, [], 0
    for line in open(path).read().split('\n'):
        if line.startswith('#'):
            continue
        if part == 0:
            if not line.strip():
                part = 1
                continue
            ch, col = line.split()
            pal[ch] = col
        elif line:
            rows.append(line)
    return pal, rows


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    grid = '--grid' in sys.argv
    pal, rows = load(args[0])
    s = int(args[2]) if len(args) > 2 else 6
    h, w = len(rows), max(len(r) for r in rows)
    x0, y0, x1, y1 = (int(v) for v in args[3:7]) if len(args) >= 7 else (0, 0, w, h)
    m = 18 if grid else 0
    im = Image.new('RGB', ((x1 - x0) * s + m, (y1 - y0) * s + m), '#c8e6a0')
    d = ImageDraw.Draw(im)
    for y in range(y0, y1):
        for x in range(x0, x1):
            ch = rows[y][x] if x < len(rows[y]) else '.'
            px, py = m + (x - x0) * s, m + (y - y0) * s
            if ch == '.':
                if ((x + y) & 1) and not grid:
                    d.rectangle([px, py, px + s - 1, py + s - 1], fill='#bedb96')
                continue
            d.rectangle([px, py, px + s - 1, py + s - 1], fill=pal[ch])
    if grid:
        for x in range(x0, x1 + 1):
            ten = x % 10 == 0
            d.line([(m + (x - x0) * s, m), (m + (x - x0) * s, im.height)], fill='#ff00ff' if ten else '#90a878', width=1)
            if ten:
                d.text((m + (x - x0) * s + 1, 2), str(x), fill='#000')
        for y in range(y0, y1 + 1):
            ten = y % 10 == 0
            d.line([(m, m + (y - y0) * s), (im.width, m + (y - y0) * s)], fill='#ff00ff' if ten else '#90a878', width=1)
            if ten:
                d.text((1, m + (y - y0) * s + 1), str(y), fill='#000')
    im.save(args[1])
    print(args[1], im.size)


if __name__ == '__main__':
    main()
