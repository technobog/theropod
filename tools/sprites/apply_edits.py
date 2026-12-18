"""Apply hand edits to a pixel grid.

python3 apply_edits.py hand/x.base.txt hand/x.edits hand/x.txt

Edits file: one edit per line, "x y chars": writes chars left to right
starting at column x of row y ("." erases, "_" leaves a pixel unchanged).
Lines starting with # are notes. Then any lone pixel with no filled
neighbor is removed.
"""
import sys


def main():
    base, edits, out = sys.argv[1:4]
    head, rows, part = [], [], 0
    for line in open(base).read().split('\n'):
        if part == 0:
            head.append(line)
            if not line.strip():
                part = 1
        elif line:
            rows.append(list(line))
    for n, line in enumerate(open(edits)):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        x, y, chars = line.split(' ', 2)
        x, y = int(x), int(y)
        for i, ch in enumerate(chars):
            if ch != '_':
                rows[y][x + i] = ch
    H, W = len(rows), len(rows[0])
    for y in range(H):
        for x in range(W):
            if rows[y][x] != '.' and not any(
                    0 <= y + dy < H and 0 <= x + dx < W and rows[y + dy][x + dx] != '.'
                    for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx):
                rows[y][x] = '.'
    open(out, 'w').write('\n'.join(head) + '\n' + '\n'.join(''.join(r) for r in rows) + '\n')


if __name__ == '__main__':
    main()
