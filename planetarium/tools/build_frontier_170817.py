#!/usr/bin/env python3
"""build_frontier_170817.py <GW170817_skymap.fits.gz> <glg_locprob_all_bn170817529_v02.fit> data/

Writes data/frontier-gw170817.json and data/frontier-grb170817a.json for js/frontier.js: the parts of the sky (99% of the probability; at 90%
the flash falls just outside this early Fermi map's region, at its 96% level) that the
gravitational waves and the gamma-ray burst of 17 August 2017 came from, each worked out without the other and without the flash of light.
Sources: LIGO document P1800381-v7, GW170817_skymap.fits.gz (the sky map of the GWTC-1 catalog, https://gwosc.org/GWTC-1/, CC BY 4.0): HEALPix NESTED,
nside 1024; and Fermi GBM's own location map, https://heasarc.gsfc.nasa.gov/FTP/fermi/data/gbm/bursts/2017/bn170817529/current/ (NASA, public):
a 512 x 512 tangent-plane map, HDU PMAP. Needs numpy. Nothing is smoothed or invented."""
import gzip, json, os, sys
import numpy as np
def hdus(raw):
    at = 0
    while at < len(raw):
        h = b''
        while b'END' + b' ' * 77 not in h: h += raw[at:at + 2880]; at += 2880
        c = {h[i:i + 8].decode().strip(): h[i + 10:i + 80].decode('latin-1').split(' /')[0].strip(" '") for i in range(0, len(h), 80) if h[i + 8:i + 9] == b'='}
        size = abs(int(c['BITPIX'])) // 8 if int(c['NAXIS']) else 0
        for k in range(int(c['NAXIS'])): size *= int(c[f'NAXIS{k + 1}'])
        yield c, at; at += (size + 2879) // 2880 * 2880
def centers(order):                     # unit vectors of the centers of the NESTED pixels
    ns = 1 << order; p = np.arange(12 * ns * ns); f = p // (ns * ns); q = p % (ns * ns); ix = np.zeros_like(p); iy = np.zeros_like(p)
    for k in range(order): ix |= ((q >> (2 * k)) & 1) << k; iy |= ((q >> (2 * k + 1)) & 1) << k
    JR = np.array([2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4])[f]; JP = np.array([1, 3, 5, 7, 0, 2, 4, 6, 1, 3, 5, 7])[f]
    x, y = (ix + .5) / ns, (iy + .5) / ns; jr = JR - x - y; nr = np.where(jr < 1, jr, np.where(jr > 3, 4 - jr, 1.))
    z = np.where(jr < 1, 1 - nr ** 2 / 3, np.where(jr > 3, nr ** 2 / 3 - 1, (2 - jr) * 2 / 3)); lon = np.pi / 4 * (JP * nr + x - y) / nr; r = np.sqrt(1 - z * z)
    return np.c_[r * np.cos(lon), r * np.sin(lon), z]
def write(name, q, order, source):
    o = np.argsort(q)[::-1]; n = int(np.searchsorted(np.cumsum(q[o]), .99 * q.sum())) + 1
    print(name, 'listed', n, 'pixels,', round(n * 41252.96 / q.size, 1), 'sq deg')
    json.dump({'source': source, 'order': order, 'best': int(o[0]), 'pixels': sorted(int(i) for i in o[:n])}, open(os.path.join(sys.argv[3], name), 'w'), separators=(',', ':'))
raw = gzip.open(sys.argv[1]).read(); c, at = list(hdus(raw))[1]; assert c['ORDERING'] == 'NESTED' and c['COORDSYS'] == 'C' and c['TTYPE1'] == 'PROB'
p = np.frombuffer(raw, '>f8', 4 * int(c['NAXIS2']), at)[::4].astype(float); s = np.sort(p)[::-1]
print('waves: total', p.sum(), '90% and 99% areas at full resolution', *[round((np.searchsorted(np.cumsum(s), k) + 1) * 41252.96 / p.size, 1) for k in (.9, .99)])
write('frontier-gw170817.json', p.reshape(-1, 16).sum(1), 8, 'GW170817_skymap.fits.gz, LIGO-P1800381-v7 (LIGO/Virgo, GWTC-1, CC BY 4.0)')
raw = open(sys.argv[2], 'rb').read(); c, at = list(hdus(raw))[1]; assert c['EXTNAME'] == 'PMAP'
m = np.frombuffer(raw, '>f8', 512 * 512, at).reshape(512, 512).astype(float); D = np.pi / 180
a0, d0, step = float(c['CRVAL1']) * D, float(c['CRVAL2']) * D, abs(float(c['CDELT1']))
v = centers(6); u = lambda a, d: np.array([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)])
w = v @ u(a0, d0); e = v @ np.array([-np.sin(a0), np.cos(a0), 0]); n = v @ np.array([-np.sin(d0) * np.cos(a0), -np.sin(d0) * np.sin(a0), np.cos(d0)])
ok = w > .3; X = np.full(len(v), -1); Y = X.copy(); X[ok] = np.round(255.5 - e[ok] / w[ok] / D / step); Y[ok] = np.round(255.5 + n[ok] / w[ok] / D / step)
ok &= (X >= 0) & (X < 512) & (Y >= 0) & (Y < 512); q = np.zeros(len(v)); q[ok] = m[Y[ok], X[ok]]
# the map's value is 1 minus the confidence level at which a place is still inside (the file's own contours, glg_loclist_all_..._v02.txt, run at 0.30, 0.040 and
# 0.0024: 1, 2 and 3 sigma), so the 99% region is where it is above 0.01
i = np.where(q > .01)[0]; print('burst: 99% region', len(i), 'pixels,', round(len(i) * 41252.96 / len(v)), 'sq deg')
json.dump({'source': 'glg_locprob_all_bn170817529_v02.fit (Fermi GBM, NASA HEASARC)', 'order': 6, 'best': int(q.argmax()), 'pixels': i.tolist()}, open(os.path.join(sys.argv[3], 'frontier-grb170817a.json'), 'w'), separators=(',', ':'))
