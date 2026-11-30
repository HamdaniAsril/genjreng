#!/usr/bin/env python3
"""Membuat ikon aplikasi (PNG) tanpa library: kotak sudut membulat warna aksen
dengan pick gitar putih. Dijalankan manual: python3 scripts/make-icons.py"""
import math
import os
import struct
import zlib

ACCENT = (0xE8, 0x59, 0x0C)  # = color.accent di src/design/tokens.ts (dijaga tes)
WHITE = (255, 255, 255)
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons')


def sd_round_box(x, y, half, r):
    qx, qy = abs(x) - (half - r), abs(y) - (half - r)
    return math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r


def sd_pick(x, y):
    """Pick gitar: segitiga terbalik dengan sudut membulat (SDF segitiga dikurangi radius).
    Koordinat -1..1, y ke bawah."""
    pts = [(-0.22, -0.26), (0.22, -0.26), (0.0, 0.30)]
    d = float('inf')
    crosses = []
    for i in range(3):
        ax, ay = pts[i]
        bx, by = pts[(i + 1) % 3]
        ex, ey = bx - ax, by - ay
        wx, wy = x - ax, y - ay
        t = min(max((wx * ex + wy * ey) / (ex * ex + ey * ey), 0.0), 1.0)
        d = min(d, math.hypot(wx - ex * t, wy - ey * t))
        crosses.append(ex * wy - ey * wx)
    inside = all(c > 0 for c in crosses) or all(c < 0 for c in crosses)
    return (-d if inside else d) - 0.17


def smooth(d, aa):
    return min(max(0.5 - d / aa, 0.0), 1.0)


def render(size):
    ss = 3  # supersampling
    rows = []
    aa = 1.0
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            r = g = b = a = 0.0
            for sy in range(ss):
                for sx in range(ss):
                    x = (px + (sx + 0.5) / ss) / size * 2 - 1
                    y = (py + (sy + 0.5) / ss) / size * 2 - 1
                    px_unit = 2.0 / size
                    box = smooth(sd_round_box(x, y, 1.0, 0.44), aa * px_unit / ss)
                    pick = smooth(sd_pick(x * 1.0, y + 0.02), aa * px_unit / ss)
                    cr = ACCENT[0] * (1 - pick) + WHITE[0] * pick
                    cg = ACCENT[1] * (1 - pick) + WHITE[1] * pick
                    cb = ACCENT[2] * (1 - pick) + WHITE[2] * pick
                    r += cr * box
                    g += cg * box
                    b += cb * box
                    a += box
            n = ss * ss
            if a > 0:
                row += bytes([round(r / a), round(g / a), round(b / a), round(255 * a / n)])
            else:
                row += bytes([0, 0, 0, 0])
        rows.append(bytes(row))
    return b''.join(rows)


def png(size, opaque=False):
    raw = render(size)
    if opaque:
        # iOS menutupi sudut transparan dengan hitam; isi penuh persegi dengan warna aksen.
        out = bytearray()
        stride = size * 4 + 1
        for y in range(size):
            out.append(0)
            for x in range(size):
                i = y * stride + 1 + x * 4
                r, g, b, a = raw[i], raw[i + 1], raw[i + 2], raw[i + 3]
                f = a / 255
                out += bytes([round(r * f + ACCENT[0] * (1 - f)), round(g * f + ACCENT[1] * (1 - f)),
                              round(b * f + ACCENT[2] * (1 - f)), 255])
        raw = bytes(out)

    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xFFFFFFFF)

    return (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9))
            + chunk(b'IEND', b''))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, size, opaque in [('icon-192.png', 192, False), ('icon-512.png', 512, False),
                               ('apple-touch-icon.png', 180, True)]:
        with open(os.path.join(OUT, name), 'wb') as f:
            f.write(png(size, opaque))
        print('wrote', name)
