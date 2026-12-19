"""Hand passes for the Triceratops adult, run after import_ref.py.

python3 hand/triceratops_adult.py   (from tools/sprites)

base.txt (imported) -> these passes -> .edits (pixel edits) -> triceratops-adult.txt

Design coordinates below are in the imported grid; the canvas gets PAD empty
rows on top so the frill's bony points can stick out above it.
"""
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PAD = 4
GREEN, ORANGE = '1234', '6789'


def load(path):
    head, rows, part = [], [], 0
    for line in open(path).read().split('\n'):
        if part == 0:
            head.append(line)
            if not line.strip():
                part = 1
        elif line:
            rows.append(list(line))
    return head, rows


def inside(x, y, poly):
    c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def main():
    head, g = load(os.path.join(HERE, 'triceratops-adult.base.txt'))
    W = len(g[0])
    g = [['.'] * W for _ in range(PAD)] + g
    H = len(g)
    get = lambda x, y: g[y + PAD][x] if 0 <= y + PAD < H and 0 <= x < W else '.'

    def put(x, y, ch):
        if 0 <= y + PAD < H and 0 <= x < W:
            g[y + PAD][x] = ch

    # --- frill: orange plate with green stripes radiating from its base,
    # lit from the top left; replaces the speckled stripes from the import
    FRILL = [(45, 8), (52, 2), (60, 0), (66, 3), (72, 5), (76, 9), (79, 16), (80, 24), (79, 32),
             (77, 40), (72, 45), (66, 47), (63, 41), (59, 35), (54, 31), (46, 29), (44, 20)]
    cx, cy = 57, 43                      # where the stripes fan out from
    paint = GREEN + ORANGE + '5'
    for _ in range(2):                   # dark specks left inside the frill by the import
        for y in range(0, 48):
            for x in range(42, 82):
                if get(x, y) == '0' and inside(x + .5, y + .5, FRILL):
                    nb = [get(x + 1, y), get(x - 1, y), get(x, y + 1), get(x, y - 1)]
                    if nb.count('0') <= 1 and '.' not in nb:
                        put(x, y, next(n for n in nb if n != '0'))
    for y in range(-1, 48):
        for x in range(42, 82):
            c = get(x, y)
            if c not in paint or not inside(x + .5, y + .5, FRILL):
                continue
            r = math.hypot(x - cx, y - cy)
            th = math.degrees(math.atan2(y - cy, x - cx)) + 0.5 * r    # gentle curve
            ph = (th + 400) % 21.0                                     # stripe period
            stripe = ph < 9.0 - 0.06 * max(0, 30 - r)                # stripes taper toward the base
            edge = ph < 1.0 or abs(ph - (9.0 - 0.06 * max(0, 30 - r))) < 1.0                          # soft stripe edges
            t = ((x - 44) / 36 + (y + 1) / 48) / 2                     # 0 lit top-left .. 1 shade
            lvl = 3 if t < 0.32 else 2 if t < 0.5 else 1 if t < 0.68 else 0
            if abs(t - 0.32) < 0.03 or abs(t - 0.5) < 0.03 or abs(t - 0.68) < 0.03:
                lvl -= (x + y) % 2                                      # checker between shades
            if edge and (x + y) % 2:
                stripe = not stripe
            if stripe:
                lvl -= 1                                                # stripes are darker
            elif (x * 7 + y * 3) % 11 == 0:
                lvl -= 1                                                # scattered scale texture
            lvl = max(0, lvl)
            put(x, y, (GREEN if stripe else ORANGE)[lvl])

    # --- bony points (epoccipitals) around the frill's rim: anchor on the
    # outline, outward direction; each is a small cream triangle
    POINTS = [((45, 12), (-1, -.6)), ((48, 6), (-.6, -1)), ((54, 2), (-.3, -1)), ((60, 0), (0, -1)),
              ((66, 3), (.45, -1)), ((71, 6), (.75, -.75)), ((76, 10), (.9, -.45)), ((79, 17), (1, -.15)),
              ((80, 25), (1, .15)), ((79, 33), (1, .45)), ((76, 41), (.8, .7))]
    bump = set()
    shade = {}
    for (ax, ay), (dx, dy) in POINTS:
        n = math.hypot(dx, dy)
        dx, dy = dx / n, dy / n
        tx, ty = -dy, dx                                  # along the rim
        bx, by = ax - dx * 1.5, ay - dy * 1.5             # base center, a little inside
        tip = (ax + dx * 3.4, ay + dy * 3.4)
        tri = [(bx + tx * 2.7, by + ty * 2.7), tip, (bx - tx * 2.7, by - ty * 2.7)]
        for y in range(ay - 5, ay + 6):
            for x in range(ax - 5, ax + 6):
                if inside(x + .5, y + .5, tri):
                    bump.add((x, y))
                    along = (x + .5 - bx) * dx + (y + .5 - by) * dy        # 0 base .. tip
                    lit = (x + .5 - bx) * -0.7 + (y + .5 - by) * -0.7       # toward top-left light
                    shade[(x, y)] = 'b' if along < 0.8 else 'd' if lit > 0.3 else 'c'
    frill = {(x, y) for y in range(-PAD, 48) for x in range(40, 84) if inside(x + .5, y + .5, FRILL)}
    for (x, y), ch in shade.items():
        put(x, y, ch)
    for (x, y) in bump:
        for ddy in (-1, 0, 1):
            for ddx in (-1, 0, 1):
                p = (x + ddx, y + ddy)
                if p not in bump and (p not in frill or get(*p) == '.'):
                    put(*p, '0')

    # --- belly: smooth cream fading to tan, replacing a flat brown patch
    BELLY = [(84, 52), (100, 47), (127, 53), (125, 67), (100, 69), (84, 63)]
    for x in range(84, 128):
        ys = [y for y in range(46, 70) if get(x, y) in 'abcd' and inside(x + .5, y + .5, BELLY)]
        if len(ys) < 2:
            continue
        top, bot = min(ys), max(ys)
        for y in ys:
            t = (y - top) / max(1, bot - top)
            ch = 'd' if t < 0.22 else 'c' if t < 0.62 else 'b'
            if 0.16 < t < 0.3 or 0.56 < t < 0.7:
                ch = 'cd'[(x + y) % 2] if t < 0.4 else 'bc'[(x + y) % 2]
            if t > 0.9 and (x + y) % 2:
                ch = 'a'
            put(x, y, ch)

    stage = os.path.join(HERE, 'triceratops-adult.stage.txt')
    open(stage, 'w').write('\n'.join(head) + '\n' + '\n'.join(''.join(r) for r in g) + '\n')
    subprocess.check_call([sys.executable, '-I', os.path.join(HERE, '..', 'apply_edits.py'), stage,
                           os.path.join(HERE, 'triceratops-adult.edits'),
                           os.path.join(HERE, 'triceratops-adult.txt')])
    os.remove(stage)


if __name__ == '__main__':
    main()
