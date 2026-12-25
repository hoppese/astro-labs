#!/usr/bin/env python3
"""data/cmb.bin: the cosmic microwave background as a small all-sky map, from NASA's own WMAP product.
  python3 tools/build_cmb.py wmap_ilc_9yr_v5.fits data/
Source: WMAP nine-year Internal Linear Combination map, https://lambda.gsfc.nasa.gov/data/map/dr5/dfp/ilc/wmap_ilc_9yr_v5.fits
(Bennett et al. 2013, ApJS 208, 20). NASA data, no copyright; acknowledge LAMBDA. Needs numpy.
The file holds one temperature per HEALPix cell (Nside 512, NESTED, galactic, mK; the mean 2.725 K is already taken out). Cells are averaged
into 0.5-degree boxes of galactic longitude (from 0, growing) and latitude (from -90 up); -0.25 mK -> 0, +0.25 mK -> 255."""
import json, os, sys
import numpy as np
src, out = sys.argv[1:3]; W, H, LIM = 720, 360, 0.25
b = open(src, 'rb').read(); i = 0
for _ in range(2):                                    # skip the primary and the table header
    while not b[i:i + 80].startswith(b'END '): i += 80
    i = (i + 80 + 2879) // 2880 * 2880
NS = 512; N = 12 * NS * NS
T = np.frombuffer(b, '>f4', 2 * N, i).reshape(N, 2)[:, 0].astype(float)
p = np.arange(N); f = p // (NS * NS); q = p % (NS * NS); ix = np.zeros(N, int); iy = np.zeros(N, int)
for k in range(9): ix |= ((q >> (2 * k)) & 1) << k; iy |= ((q >> (2 * k + 1)) & 1) << k
JR = np.array([2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4])[f]; JP = np.array([1, 3, 5, 7, 0, 2, 4, 6, 1, 3, 5, 7])[f]
x, y = (ix + .5) / NS, (iy + .5) / NS; jr = JR - x - y
nr = np.where(jr < 1, jr, np.where(jr > 3, 4 - jr, 1.)); z = np.where(jr < 1, 1 - nr**2 / 3, np.where(jr > 3, nr**2 / 3 - 1, (2 - jr) * 2 / 3))
lon = np.degrees(np.pi / 4 * (JP * nr + x - y) / nr) % 360; lat = np.degrees(np.arcsin(z))
k = np.minimum((lat + 90) * H / 180, H - 1).astype(int) * W + (lon * W / 360).astype(int) % W
n = np.bincount(k, minlength=W * H); s = np.bincount(k, T, W * H); m = np.where(n, s / np.maximum(n, 1), np.nan).reshape(H, W)
for r in range(H):                                    # the few boxes at the poles that no cell center falls in
    g = np.isfinite(m[r]); m[r] = np.interp(np.arange(W), np.where(g)[0], m[r][g], period=W)
print('rms %.4f mK, min %.3f, max %.3f, mean %.5f' % (T.std(), T.min(), T.max(), T.mean()))
np.clip((m / LIM + 1) * 127.5 + .5, 0, 255).astype('u1').tofile(os.path.join(out, 'cmb.bin'))
json.dump({'w': W, 'h': H, 'limit_mK': LIM, 'source': 'WMAP nine-year ILC map (NASA / WMAP Science Team, via LAMBDA)'}, open(os.path.join(out, 'cmb.json'), 'w'))
