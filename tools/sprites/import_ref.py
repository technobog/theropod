"""Turn a reference painting into a starting pixel grid for hand cleanup.

python3 import_ref.py refs/triceratops.png 200 hand/triceratops-adult.txt [zones.json]

1. Separates the animal from the backdrop: flood-fills from the image edges
   through everything that isn't the dark outline, then drops enclosed
   patches of backdrop color (gaps between legs).
2. Sorts every source pixel into skin (green) or warm (orange/cream) by hue;
   dark pixels are outline/creases. Warm and cream overlap too much in color
   to separate automatically, so cream areas (horns, beak, belly...) are
   drawn by hand as polygons in grid coordinates in zones.json
   ({"cream": [[[x, y], ...], ...], "stripe": [...]}). Warm cells in a
   stripe zone are stripe; anywhere else they count as skin highlights.
3. Samples onto a grid `width` pixels wide. Each cell takes its majority
   material; its shade is the cell's average brightness in that material,
   mapped onto that material's ramp. Cells near the boundary between two
   shades get a checkerboard mix, which gives the scaly texture.
4. Inside any "smooth" zone, each pixel takes the majority material (skin
   or stripe) of its neighborhood, keeping its shade, so stripes become
   clean bands instead of speckle. Everywhere, a pixel whose four
   neighbors all share one other color takes that color.
5. Redraws a clean one-pixel outline around the silhouette.

The output is a text grid (palette lines, a blank line, then rows; "." is
empty) meant to be finished by hand; it is only the starting point.
"""
import colorsys
import json
import sys
from collections import deque
import numpy as np
from PIL import Image

RAMPS = {  # material -> (palette chars, colors dark..light)
    'skin': ('12345', ['#3a441a', '#56602a', '#737d32', '#929a3c', '#b0b252']),
    'stripe': ('6789', ['#7a4418', '#a8621e', '#cc8a2c', '#e6ad4c']),
    'cream': ('abcd', ['#8f6c3c', '#b8955c', '#dcbc7e', '#f2dca4']),
}
EXTRA = [('0', '#1e1a10'), ('e', '#f4c430'), ('f', '#fff6dc'), ('g', '#7a2a2a'), ('h', '#c4565a')]
MATS = ['skin', 'stripe', 'cream']


def flood(seed, passable):
    H, W = passable.shape
    m = np.zeros((H, W), bool)
    q = deque()
    for y, x in zip(*np.where(seed & passable)):
        m[y, x] = True
        q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not m[ny, nx] and passable[ny, nx]:
                m[ny, nx] = True
                q.append((ny, nx))
    return m


def material(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(rgb / 255))
    return 0 if h * 360 >= 45 else 1


def inside_poly(x, y, poly):
    c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def main():
    src, width, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    zones = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {'cream': []}
    im = np.asarray(Image.open(src).convert('RGB')).astype(int)
    H, W, _ = im.shape
    lum = im @ np.array([0.299, 0.587, 0.114])
    dark = lum < 70
    border = np.zeros((H, W), bool)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    inside = ~flood(border, ~dark)
    bg = np.median(im[:30, :30].reshape(-1, 3), 0)
    inside &= np.abs(im - bg).sum(2) > 30            # enclosed backdrop holes
    ys, xs = np.where(inside)
    seed = np.zeros((H, W), bool)
    seed[int(np.median(ys)), int(np.median(xs))] = True
    body = flood(seed, inside)
    ys, xs = np.where(body)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    f = (x1 - x0) / width
    w, h = width, int(np.ceil((y1 - y0) / f))
    # per-pixel material (only where needed: inside the body box)
    mat = np.full((H, W), -1)
    sub = body & ~dark
    lut = {}
    for y, x in zip(*np.where(sub)):
        key = tuple(im[y, x] // 4)
        if key not in lut:
            lut[key] = material(im[y, x].astype(float))
        mat[y, x] = lut[key]
    cell_mat = np.full((h, w), -1)
    cell_val = np.zeros((h, w))
    for j in range(h):
        for i in range(w):
            sy0, sy1 = int(y0 + j * f), int(y0 + (j + 1) * f)
            sx0, sx1 = int(x0 + i * f), int(x0 + (i + 1) * f)
            m = body[sy0:sy1, sx0:sx1]
            if m.mean() < 0.5:
                continue
            if dark[sy0:sy1, sx0:sx1][m].mean() > 0.4:
                cell_mat[j, i] = 9                       # outline / crease
                continue
            mm = mat[sy0:sy1, sx0:sx1]
            counts = [(mm == k).sum() for k in range(2)]
            k = int(np.argmax(counts))
            cell_val[j, i] = lum[sy0:sy1, sx0:sx1][mm == k].mean()
            if k == 1:
                pt = (i + 0.5, j + 0.5)
                if any(inside_poly(*pt, p) for p in zones['cream']):
                    k = 2
                elif not any(inside_poly(*pt, p) for p in zones.get('stripe', [])):
                    k = 0
                    cell_val[j, i] = min(cell_val[j, i], lum[sy0:sy1, sx0:sx1][mm == 0].max() if counts[0] else cell_val[j, i])
            cell_mat[j, i] = k
    # shade: map each material's brightness range onto its ramp (by quantiles)
    grid = [['.'] * w for _ in range(h)]
    for k, name in enumerate(MATS):
        chars = RAMPS[name][0]
        vals = cell_val[cell_mat == k]
        if not len(vals):
            continue
        n = len(chars)
        cuts = np.quantile(vals, np.linspace(0, 1, n + 1)[1:-1])
        for j, i in zip(*np.where(cell_mat == k)):
            v = cell_val[j, i]
            lvl = int(np.searchsorted(cuts, v))
            # checker mix near a boundary between shades
            lo = cuts[lvl - 1] if lvl > 0 else None
            hi = cuts[lvl] if lvl < n - 1 else None
            band = (hi - lo) if (lo is not None and hi is not None) else 12
            if hi is not None and hi - v < band * 0.18 and (i + j) % 2:
                lvl += 1
            elif lo is not None and v - lo < band * 0.18 and (i + j) % 2 == 0:
                lvl -= 1
            grid[j][i] = chars[lvl]
    for j, i in zip(*np.where(cell_mat == 9)):
        grid[j][i] = '0'
    skin, stripe = RAMPS['skin'][0], RAMPS['stripe'][0]
    to_stripe = dict(zip(skin, '67899'))
    to_skin = dict(zip(stripe, '1234'))
    for _ in range(2):
        nxt = [r[:] for r in grid]
        for j in range(1, h - 1):
            for i in range(1, w - 1):
                c = grid[j][i]
                if c not in skin + stripe or not any(inside_poly(i + 0.5, j + 0.5, p) for p in zones.get('smooth', [])):
                    continue
                nb = [grid[jj][ii] for jj in range(j - 2, j + 3) for ii in range(i - 2, i + 3)
                      if 0 <= jj < h and 0 <= ii < w and abs(jj - j) + abs(ii - i) <= 2]
                ns = sum(1 for n in nb if n in skin)
                nt = sum(1 for n in nb if n in stripe)
                if c in skin and nt > ns * 1.4:
                    nxt[j][i] = to_stripe[c]
                elif c in stripe and ns > nt * 1.4:
                    nxt[j][i] = to_skin[c]
        grid = nxt
    for j in range(1, h - 1):
        for i in range(1, w - 1):
            nb = {grid[j - 1][i], grid[j + 1][i], grid[j][i - 1], grid[j][i + 1]}
            if grid[j][i] not in '.0' and len(nb) == 1 and not nb & {'.', '0', grid[j][i]}:
                grid[j][i] = nb.pop()
    # clean silhouette outline
    for j in range(h):
        for i in range(w):
            if grid[j][i] == '.':
                continue
            for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                jj, ii = j + dj, i + di
                if not (0 <= jj < h and 0 <= ii < w) or grid[jj][ii] == '.':
                    grid[j][i] = '0'
                    break
    with open(out, 'w') as fh:
        fh.write('# pixel sprite: palette lines (char color), a blank line, then rows; "." = empty\n')
        pal = EXTRA[:1] + [(c, col) for name in MATS for c, col in zip(*RAMPS[name])] + EXTRA[1:]
        for c, col in pal:
            fh.write(f'{c} {col}\n')
        fh.write('\n')
        for row in grid:
            fh.write(''.join(row) + '\n')
    print(out, f'{w}x{h}')


if __name__ == '__main__':
    main()
