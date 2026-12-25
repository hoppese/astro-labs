#!/usr/bin/env python3
"""build_frontier.py <LALInference_skymap.fits.gz> data/

Writes data/frontier-gw150914.json: the part of the sky GW150914 came from, for js/frontier.js.
Source: https://gwosc.org/GW150914data/P1500227/LALInference_skymap.fits.gz (LIGO Scientific and Virgo Collaborations, CC BY 4.0;
the map of Abbott et al. 2016, ApJL 826, L13). HEALPix, NESTED, equatorial, nside 512, one probability per pixel.
The probabilities are summed into nside-64 pixels (64 small ones each; NESTED order, so they are neighbors in the file); the
output lists the fewest of these that hold 90% of the probability, and the most probable one. Nothing is smoothed or invented.
"""
import gzip, json, os, sys
import numpy as np

raw = gzip.open(sys.argv[1]).read()
at, hdr = 0, []
for _ in range(2):                      # the primary header, then the table's
    h = b''
    while b'END' + b' ' * 77 not in h: h += raw[at:at + 2880]; at += 2880
    hdr.append(h.decode('latin-1'))
assert 'NESTED' in hdr[1] and "COORDSYS= 'C " in hdr[1]
p = np.frombuffer(raw[at:at + 4 * 12 * 512 ** 2], '>f4').astype(float)
q = p.reshape(-1, 64).sum(1)
order = np.argsort(q)[::-1]
n = int(np.searchsorted(np.cumsum(q[order]), 0.9 * q.sum())) + 1
small = np.sort(p)[::-1]
print('total probability', q.sum(), '; 90% area at nside 512:', (np.searchsorted(np.cumsum(small), 0.9 * p.sum()) + 1) * 41252.96 / p.size,
      'sq deg; listed:', n, 'pixels,', n * 41252.96 / q.size, 'sq deg')
json.dump({'source': 'GWOSC, LALInference_skymap.fits.gz (LIGO/Virgo, CC BY 4.0)', 'order': 6, 'best': int(order[0]), 'pixels': sorted(int(i) for i in order[:n])},
          open(os.path.join(sys.argv[2], 'frontier-gw150914.json'), 'w'), separators=(',', ':'))
